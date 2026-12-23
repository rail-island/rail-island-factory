// The front and the boiler of the Darjeeling B class (inDhrB.ts): the bowed red beam between the plate frames with
// "788 B" on it, chopper coupler and side chains, the plank the sanders step on and the hoops they hold, the round
// sand drum, the smokebox door in its white ring, the big barred headlamp on its shelf ahead of the capped chimney,
// the saddle tank that bulges out past the boiler, the steel dome. Shapes from the front three-quarter photograph
// of 788; measures from 782's side (inDhrBParts.ts).

import { ngon, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { DHRB, across, collar, onSide, pipe, rivet, slabXZ, under } from "./inDhrBParts.ts";
import type { Pt, Steam } from "./steamParts.ts";
import { strokeText } from "./strokeFont.ts";

/** The saddle tank's right half, foot to crown: drawn in under its widest line, which lies at the boiler's height. */
const TANK_HALF: Pt[] = [[0.7, 1.03], [0.79, 1.08], [0.835, 1.17], [0.85, 1.28], [0.84, 1.39], [0.805, 1.5], [0.745, 1.605], [0.66, 1.7], [0.55, 1.78], [0.42, 1.84], [0.28, 1.88], [0.14, 1.896], [0, 1.9]];
/** The whole section, round from the right foot to the left, grown outward by `g`. */
const tankSection = (g: number): Pt[] => {
  const right = TANK_HALF.map(([z, y]): Pt => {
    const L = Math.hypot(z, y - 1.24);
    return z === 0 ? [0, y + g] : [z + (g * z) / L, y + (g * (y - 1.24)) / L];
  });
  return [...right, ...right.slice(0, -1).reverse().map(([z, y]): Pt => [-z, y])];
};

function beam(t: Steam): void {
  const m = t.m;
  const bow = (z: number) => 0.2 - 0.085 * (1 - (z / 0.56) * (z / 0.56));
  const zs = [-0.56, -0.38, -0.19, 0, 0.19, 0.38, 0.56];
  /** A bowed plate between the frames, y0..y1, `d` ahead of the beam's line. */
  const bowed = (mat: string, y0: number, y1: number, d: number) => {
    slabXZ(t, mat, [...zs.map((z): Pt => [bow(z) - d, z]), [0.3 - d * 0.1, 0.558], [0.3 - d * 0.1, -0.558]], y0, y1);
  };
  m.scope("front beam", () => {
    bowed("beam", 0.415, 0.64, 0);
    bowed("frame", 0.325, 0.42, -0.06);
    bowed("beam", 0.235, 0.33, 0);
    for (const s of [-1, 1]) {
      // the angle plates on the frames' ends, beside the beam
      t.sideBox("frame", s, 0.185, 0.2, 0.2, 0.64, 0.565, 0.7);
      for (const y of [0.28, 0.4, 0.52]) rivet(t, "frame", 0.185, y, s * 0.655, [1, 0, 0], 0.016);
      for (const z of [0.12, 0.3, 0.45]) for (const y of [0.45, 0.605]) rivet(t, "beam", bow(z) - 0.001, y, s * z, [1, 0, 0], 0.015);
    }
  });
  m.scope("beam figures", () => {
    // white on the beam's right half, each figure on its own stretch of the bow
    const put = (text: string, z: number, y: number, h: number) => {
      const w = h * 0.55;
      const pts = strokeText(text, 0, y, h, w, 0, true);
      m.facets("figures", pts.map(([u, v]): Vec3 => [t.X(bow(z + u + w / 2) - 0.005), v, z + u + w / 2]), [1, 0, 0]);
    };
    put("7", 0.42, 0.535, 0.075);
    put("8", 0.365, 0.535, 0.075);
    put("8", 0.31, 0.535, 0.075);
    put("B", 0.365, 0.44, 0.065);
  });
  m.scope("front coupler", () => {
    // the central chopper in its slot, its hook, and the side chains
    t.box("steelDark", 0.01, 0.24, 0.335, 0.41, -0.11, 0.11);
    t.box("steelDark", 0, 0.05, 0.3, 0.44, -0.075, 0.075);
    for (const s of [-1, 1]) chain(t, s, 0.12, 0.46, 0.5, 1);
  });
  m.scope("sander's step", () => {
    // a plank across the whole front, bowed, its ends turned up
    const zz = [-1.1, -0.98, -0.6, 0, 0.6, 0.98, 1.1], lift = [0.03, 0, 0, 0, 0, 0, 0.03], ahead = [0.24, 0.2, 0.15, 0.12, 0.15, 0.2, 0.24];
    for (let i = 0; i + 1 < zz.length; i++) {
      const [a, b] = [i, i + 1];
      const P = (k: number, x: number): Vec3 => [t.X(x), 0.195 + lift[k]!, zz[k]!];
      m.slab("steelDark", [P(a, ahead[a]!), P(b, ahead[b]!), P(b, ahead[b]! + 0.26), P(a, ahead[a]! + 0.26)], [0, -0.028, 0]);
    }
    for (const s of [-1, 1]) t.sideBox("frame", s, 0.34, 0.37, 0.19, 0.3, 0.587, 0.62);
  });
  m.scope("hoops", () => {
    // from the plank up past the beam and in over it, one each side
    for (const s of [-1, 1]) {
      pipe(t, "hoop", onSide(s, [[0.3, 0.19, 1.03], [0.29, 0.6, 1.03], [0.3, 0.98, 1.03], [0.31, 1.06, 0.96], [0.33, 1.07, 0.56], [0.33, 1.02, 0.49], [0.33, 0.64, 0.49]]), 0.018, 6);
    }
  });
  m.scope("sand drum", () => {
    const oval = (k: number): Ring => ngon(16, 1, Math.PI / 16, 0, 0).map(([a, b]): [number, number] => [t.X(0.41) + a * 0.235 * k, b * 0.4 * k]);
    m.loft("paint", oval(1), 0.63, oval(1), 0.79, false);
    m.loft("frame", oval(1.03), 0.785, oval(1.03), 0.805);
    under(t, "frame", oval(1.03), 0.785);
    // the platform it stands on
    t.box("frame", 0.21, 0.62, 0.6, 0.644, -0.555, 0.555);
  });
}

/** Three links of a side chain hanging from (x, y) at |z| on side s; e: +1 the front, -1 the rear. */
export function chain(t: Steam, s: number, x: number, y: number, z: number, e: number): void {
  const m = t.m;
  let [cy, cx] = [y, x];
  t.sideBox("chain", s, Math.min(cx, cx + e * 0.05), Math.max(cx, cx + e * 0.05), cy - 0.02, cy + 0.02, z - 0.03, z + 0.03);
  for (let i = 0; i < (e > 0 ? 3 : 2); i++) {
    const flat = i % 2 === 0;
    const w = 0.022;
    const p: Vec3[] = [[0, 0.036], [w, 0], [0, -0.036], [-w, 0]].map(([a, b]): Vec3 => (flat ? [t.X(cx), cy + b!, s * z + a!] : [t.X(cx) + a!, cy + b!, s * z]));
    for (let k = 0; k < 4; k++) m.rod("chain", p[k]!, p[(k + 1) % 4]!, 0.009, 4);
    cy -= 0.056;
  }
  // the hook at its end
  t.sideBox("chain", s, cx - 0.012, cx + 0.012, cy - 0.05, cy + 0.03, z - 0.012, z + 0.012);
  cx -= e * 0.03;
  t.sideBox("chain", s, cx - 0.02, cx + 0.02, cy - 0.065, cy - 0.045, z - 0.012, z + 0.012);
}

function smokebox(t: Steam): void {
  const m = t.m;
  const B = DHRB.boiler, S = DHRB.smokebox;
  m.scope("smokebox", () => {
    t.cylX("smokebox", S.x0, S.x1 + 0.02, 0, B.y, S.r, 24);
    t.box("smokebox", 0.66, 1.06, 0.6, 0.95, -0.46, 0.46);
  });
  m.scope("smokebox band", () => t.cylX("bandBrass", S.x0 + 0.03, S.x0 + 0.095, 0, B.y, S.r + 0.008, 24, false));
  m.scope("smokebox ring", () => {
    // the flat white ring round the door
    m.tube("ring", "x", 0, B.y, S.r + 0.012, 0.335, t.X(S.x0 - 0.012), t.X(S.x0 + 0.02), 20, Math.PI / 20);
    for (let k = 0; k < 12; k++) {
      const a = ((k + 0.5) / 12) * Math.PI * 2;
      rivet(t, "ring", S.x0 - 0.012, B.y + 0.41 * Math.sin(a), 0.41 * Math.cos(a), [1, 0, 0], 0.012);
    }
  });
  m.scope("smokebox door", () => {
    const X = t.X(S.x0);
    const [r0, r1] = [ngon(20, 0.35, Math.PI / 20, 0, B.y), ngon(20, 0.25, Math.PI / 20, 0, B.y)];
    m.sweep("smokebox", "x", r0, X - 0.012, r0, X + 0.022);
    m.sweep("smokebox", "x", r0, X + 0.022, r1, X + 0.04);
    // two straps to the hinge post on the left side, the post's white knuckles
    for (const dy of [-0.13, 0.13]) {
      m.slab("strap", [[X + 0.052, B.y + dy - 0.022, 0.02], [X + 0.052, B.y + dy + 0.022, 0.02], [X + 0.052, B.y + dy + 0.022, -0.37], [X + 0.052, B.y + dy - 0.022, -0.37]], [-0.035, 0, 0]);
      m.prism("ring", ngon(6, 0.024, 0, X + 0.035, -0.37), B.y + dy - 0.045, B.y + dy + 0.045);
      under(t, "ring", ngon(6, 0.024, 0, X + 0.035, -0.37), B.y + dy - 0.045);
    }
    m.prism("strap", ngon(6, 0.012, 0, X + 0.035, -0.37), B.y - 0.22, B.y + 0.22);
    under(t, "strap", ngon(6, 0.012, 0, X + 0.035, -0.37), B.y - 0.22);
    // the dart: a white boss, its handles, one hanging red
    t.cylX("ring", S.x0 - 0.075, S.x0 - 0.03, 0, B.y, 0.045, 10);
    t.cylX("steelDark", S.x0 - 0.13, S.x0 - 0.07, 0, B.y, 0.018, 8);
    m.rod("redPart", [X + 0.12, B.y + 0.03, 0.02], [X + 0.11, B.y - 0.2, 0.04], 0.012, 6);
    m.rod("steelDark", [X + 0.09, B.y, 0], [X + 0.09, B.y - 0.02, 0.12], 0.011, 6);
  });
  m.scope("steam pipes", () => {
    for (const s of [-1, 1]) {
      // copper, from the tank's foot round into the front of the steam chest, and the exhaust behind it
      pipe(t, "copper", onSide(s, [[1.12, 1.09, 0.7], [0.98, 1.11, 0.7], [0.86, 1.08, 0.68], [0.75, 1.0, 0.63], [0.64, 0.87, 0.56], [0.55, 0.74, 0.5], [0.5, 0.62, 0.48]]), 0.034, 6);
      pipe(t, "copper", onSide(s, [[0.93, 1.05, 0.34], [0.93, 1.06, 0.48], [0.94, 1.0, 0.58], [0.95, 0.88, 0.63]]), 0.046, 6);
    }
  });
}

function headlamp(t: Steam): void {
  const m = t.m;
  const [x0, x1, y, r] = [0.1, 0.42, 2.12, 0.235];
  m.scope("headlamp", () => {
    t.cylX("lampBody", x0 + 0.03, x1 - 0.05, 0, y, r, 20);
    m.sweep("lampBody", "x", ngon(20, r, Math.PI / 20, 0, y), t.X(x1 - 0.05), ngon(20, r * 0.72, Math.PI / 20, 0, y), t.X(x1));
    m.tube("chrome", "x", 0, y, r + 0.012, r - 0.03, t.X(x0), t.X(x0 + 0.05), 20, Math.PI / 20);
    const lens = ngon(20, r - 0.025, Math.PI / 20, 0, y);
    m.sweep("lampHead", "x", lens, t.X(x0 + 0.032), lens, t.X(x0 + 0.02));
    // the grille's bars across the lens
    for (const dy of [-0.15, -0.09, -0.03, 0.03, 0.09, 0.15]) {
      const h = Math.sqrt((r - 0.02) ** 2 - dy * dy);
      m.rod("grille", [t.X(x0 + 0.006), y + dy, -h], [t.X(x0 + 0.006), y + dy, h], 0.007, 4, false);
    }
    // the hinges and catch on its rim
    for (const s of [-1, 1]) t.sideBox("lampBody", s, x0 + 0.02, x0 + 0.1, y - 0.04, y + 0.04, r - 0.01, r + 0.03);
  });
  m.scope("lamp shelf", () => {
    t.box("steelDark", 0.06, 0.52, 1.83, 1.85, -0.17, 0.17);
    t.box("lampBody", 0.2, 0.34, 1.85, 1.92, -0.1, 0.1);
    // the post up from the smokebox's front, broader at its foot, and the stays
    m.slab("steelDark", [[t.X(0.475), 1.58, -0.12], [t.X(0.475), 1.58, 0.12], [t.X(0.475), 1.83, 0.07], [t.X(0.475), 1.83, -0.07]], [-0.03, 0, 0]);
    for (const s of [-1, 1]) {
      pipe(t, "steelDark", onSide(s, [[0.08, 1.83, 0.12], [0.55, 1.65, 0.1]]), 0.012, 6);
      // the red hand loops under the shelf
      pipe(t, "redPart", onSide(s, [[0.1, 1.83, 0.17], [0.1, 1.75, 0.3], [0.32, 1.75, 0.3], [0.42, 1.83, 0.17]]), 0.012, 6);
    }
  });
}

function chimney(t: Steam): void {
  const m = t.m;
  const c = DHRB.chimney, B = DHRB.boiler;
  m.emit("smoke", [t.X(c.x), c.top, 0], c.r);
  m.scope("chimney", () => {
    const ring = (r: number): Ring => ngon(16, r, 0, t.X(c.x), 0);
    m.loft("smokebox", ring(0.2), B.y + 0.37, ring(c.r + 0.03), B.y + 0.46, false);
    m.loft("smokebox", ring(c.r + 0.03), B.y + 0.46, ring(c.r), B.y + 0.52, false);
    m.loft("smokebox", ring(c.r), B.y + 0.52, ring(c.r), c.top - 0.24, false);
    // the cap: a collar of worn brass flaring out to a dark lip, open at the top
    m.loft("capBrass", ring(c.r + 0.012), c.top - 0.25, ring(c.r + 0.02), c.top - 0.12, false);
    m.loft("capBrass", ring(c.r + 0.02), c.top - 0.12, ring(c.r + 0.05), c.top - 0.06, false);
    m.loft("smokebox", ring(c.r + 0.066), c.top - 0.06, ring(c.r + 0.066), c.top, false);
    under(t, "capBrass", ring(c.r + 0.012), c.top - 0.25);
    const [o, i] = [ring(c.r + 0.066), ring(c.r - 0.01)];
    for (let k = 0; k < 16; k++) {
      const n = (k + 1) % 16;
      const P = (p: readonly number[], y: number): Vec3 => [p[0]!, y, p[1]!];
      m.facets("smokebox", [P(o[k]!, c.top), P(o[n]!, c.top), P(i[n]!, c.top), P(o[k]!, c.top), P(i[n]!, c.top), P(i[k]!, c.top)], [0, 1, 0]);
      m.facets("smokebox", [P(o[k]!, c.top - 0.06), P(o[n]!, c.top - 0.06), P(i[n]!, c.top - 0.06), P(o[k]!, c.top - 0.06), P(i[n]!, c.top - 0.06), P(i[k]!, c.top - 0.06)], [0, -1, 0]);
      m.facets("coal", [P(i[k]!, c.top - 0.12), P(i[n]!, c.top - 0.12), P(i[n]!, c.top), P(i[k]!, c.top - 0.12), P(i[n]!, c.top), P(i[k]!, c.top)], [t.X(c.x) - (i[k]![0]! + i[n]![0]!) / 2, 0, -(i[k]![1]! + i[n]![1]!) / 2]);
    }
    m.prism("coal", ring(c.r - 0.01), c.top - 0.121, c.top - 0.12);
  });
}

function saddleTank(t: Steam): void {
  const m = t.m;
  const T = DHRB.tank;
  m.scope("saddle tank", () => {
    const sec = tankSection(0);
    t.section("paint", T.x0, T.x1, sec);
    // the angle rings that bind both ends, and the rivets on the ends and round the wrapper
    const rim = tankSection(0.012);
    for (const [a, b] of [[T.x0 + 0.004, T.x0 + 0.05], [T.x1 - 0.05, T.x1 - 0.004]] as Pt[]) t.section("paint", a, b, rim);
    const line = tankSection(0.012);
    for (let i = 0; i + 1 < line.length; i++) {
      const [p, q] = [line[i]!, line[i + 1]!];
      const L = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const n: Vec3 = [0, -(q[0] - p[0]) / L, (q[1] - p[1]) / L];
      for (const k of [0.25, 0.75]) {
        const [z, y] = [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
        if (k < 0.5) rivet(t, "paint", T.x0 + 0.027, y, z, n, 0.015);
        else rivet(t, "paint", T.x1 - 0.027, y, z, n, 0.014);
        const [zi, yi] = [z - n[2] * 0.05, y - n[1] * 0.05];
        rivet(t, "paint", T.x0, yi, zi, [1, 0, 0], 0.014);
      }
    }
  });
  m.scope("tank filler", () => {
    t.cylY("paint", 1.55, 0, 1.86, 1.97, 0.18, 16, false);
    collar(t, "frame", 1.55, 0, 1.97, 1.995, 0.205, 16);
    t.cylY("frame", 1.55, 0, 1.995, 2.015, 0.12, 12);
  });
  m.scope("fire iron rests", () => {
    // a forked rest on each shoulder of the tank and a hook behind
    for (const s of [-1, 1]) {
      pipe(t, "paint", onSide(s, [[1.18, 1.7, 0.6], [1.18, 1.92, 0.6]]), 0.015, 4);
      pipe(t, "paint", onSide(s, [[1.18, 2.03, 0.66], [1.18, 1.95, 0.64], [1.18, 1.92, 0.6], [1.18, 1.95, 0.56], [1.18, 2.03, 0.54]]), 0.013, 4);
    }
  });
  m.scope("tool boxes", () => {
    for (const s of [-1, 1]) {
      t.sideBox("paint", s, 1.36, 1.8, 0.8, 1.025, 0.5, 0.74);
      t.sideBox("steelDark", s, 1.35, 1.81, 0.965, 0.98, 0.51, 0.75);
      t.sideBox("brassDull", s, 1.55, 1.61, 0.93, 0.975, 0.74, 0.755);
    }
  });
}

function domeAndBarrel(t: Steam): void {
  const m = t.m;
  const B = DHRB.boiler, D = DHRB.dome;
  m.scope("barrel", () => {
    t.cylX("barrel", DHRB.smokebox.x1, 4.7, 0, B.y, B.r, 24, false);
    for (const x of [2.18, 2.82]) t.cylX("steelDark", x - 0.02, x + 0.02, 0, B.y, B.r + 0.01, 24);
  });
  m.scope("dome", () => {
    const ring = (r: number): Ring => ngon(18, r, 0, t.X(D.x), 0);
    m.loft("domeSteel", ring(D.r + 0.04), 1.42, ring(D.r + 0.03), 1.56, false);
    m.loft("domeSteel", ring(D.r + 0.03), 1.56, ring(D.r), 1.62, false);
    m.loft("domeSteel", ring(D.r), 1.62, ring(D.r), 1.92, false);
    let [r0, y0] = [D.r, 1.92];
    for (const a of [0.35, 0.7, 1.05, 1.35]) {
      const [r1, y1] = [D.r * Math.cos(a), 1.92 + (D.top - 1.92) * Math.sin(a)];
      m.loft("domeSteel", ring(r0), y0, ring(r1), y1, a > 1.3);
      r0 = r1;
      y0 = y1;
    }
  });
  m.scope("safety valves", () => {
    for (const dx of [-0.075, 0.075]) {
      t.cylY("brassDull", D.x + dx, 0, D.top - 0.03, D.top + 0.1, 0.035, 8);
      collar(t, "brassDull", D.x + dx, 0, D.top + 0.1, D.top + 0.13, 0.05, 8);
    }
  });
  m.scope("clack valves", () => {
    for (const s of [-1, 1]) {
      collar(t, "brassDull", 2.5, s * 0.45, 1.02, 1.3, 0.035, 8);
      t.cylX("brassDull", 2.44, 2.56, s * 0.45, 1.12, 0.06, 8);
      collar(t, "steelDark", 2.5, s * 0.45, 1.3, 1.36, 0.06, 8);
      pipe(t, "steelDark", onSide(s, [[2.5, 1.04, 0.45], [2.54, 0.88, 0.62], [2.8, 0.82, 0.7]]), 0.016, 4);
      // the rail from the tank to the bunker, over the barrel
      pipe(t, "steelDark", onSide(s, [[2.1, 1.62, 0.76], [2.9, 1.64, 0.9]]), 0.011, 4);
    }
  });
}

/** Everything ahead of the bunker above the frames. */
export function drawFront(t: Steam): void {
  beam(t);
  smokebox(t);
  headlamp(t);
  chimney(t);
  saddleTank(t);
  domeAndBarrel(t);
  // the firebox's jacket under the coal, seen through the sheet's opening
  across(t, "smokebox", [[-0.56, 0.62], [0.56, 0.62], [0.56, 1.35], [0.4, 1.58], [-0.4, 1.58], [-0.56, 1.35]], 2.9, 4.74);
}
