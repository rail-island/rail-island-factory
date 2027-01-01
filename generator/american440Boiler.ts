// The Golden Spike 4-4-0s' boiler and what stands on it (american440.ts): the smokebox with its
// flat front, the stack, the headlamp on its shelf, the domes and the bell. Source x, as there.

import type { Vec3 } from "./meshCore.ts";
import type { Pt, Steam } from "./steamParts.ts";
import { plate } from "./vehicleParts.ts";
import { at, cutRect, endFace, fan, letter, outline, oval, paint, PILOT, radiusAt, rectPts, sideFace, turnX, turnY, turnZ, type Engine, type Face, type Station } from "./american440Parts.ts";

/** The smokebox, its flat riveted front with the door and the number disc on it, and the saddle. */
export function smokebox(t: Steam, e: Engine): void {
  const m = t.m;
  const [x0, x1] = e.sb;
  const jupiter = e.livery === "jupiter";
  const num = jupiter ? 0.2 : 0.27;
  m.scope("smokebox", () => {
    turnX(t, 0, e.y, jupiter
      ? [[x1, e.r, "smokebox"], [x1, e.sr, "smokebox"], [x0, e.sr, "smokebox"]]
      : [[x1, e.r, "smokebox"], [x1, e.sr, "smokebox"], [x0 + 0.06, e.sr, "smokebox"], [x0 + 0.06, e.sr + 0.04, "smokebox"], [x0, e.sr + 0.04, "smokebox"]], 28);
    t.box("smokebox", jupiter ? 2.5 : 2.36, 3.42, 0.62, e.y - e.sr * 0.7, -0.6, 0.6);
  });
  m.scope("smokebox door", () => {
    // one plane across the whole front: a broad door a finger's breadth proud of its ring
    if (jupiter) turnX(t, 0, e.y, [[x0, e.sr, "smokeFront"], [x0, 0.5, "smokeFront"], [x0 - 0.02, 0.48, "smokeFront"], [x0 - 0.02, 0.4, "smokeFront"], [x0 - 0.035, 0.385, "smokeFront"], [x0 - 0.035, num - 0.02, "smokeFront"]], 28);
    else turnX(t, 0, e.y, [[x0, e.sr + 0.04, "smokeFront"], [x0, 0.52, "smokeFront"], [x0 - 0.03, 0.505, "smokeFront"], [x0 - 0.03, num - 0.03, "smokeFront"]], 28);
    const bolts = jupiter ? 14 : 20;
    for (let k = 0; k < bolts; k++) {
      const a = ((k + 0.5) / bolts) * Math.PI * 2, r = jupiter ? 0.59 : 0.635;
      turnX(t, r * Math.cos(a), e.y + r * Math.sin(a), [[x0 + 0.002, 0.018, "smokebox"], [x0 - 0.015, 0, "smokebox"]], 6);
    }
    // the hinges on the engine's left and the latch under the number
    const xf = jupiter ? x0 - 0.035 : x0 - 0.03;
    for (const v of [-0.24, 0.24]) {
      t.box("smokebox", xf - 0.022, xf + 0.02, e.y + v - 0.025, e.y + v + 0.025, -0.58, -0.3);
      t.cylY("smokebox", xf - 0.01, -0.53, e.y + v - 0.055, e.y + v + 0.055, 0.03, 6);
    }
    if (!jupiter) m.rod("smokebox", at(t, xf - 0.05, e.y - 0.25, -0.12), at(t, xf - 0.07, e.y - 0.4, -0.18), 0.016, 5);
  });
  m.scope("number plate", () => {
    const xf = x0 - 0.03;
    turnX(t, 0, e.y, [[xf, num - 0.012, "brass"], [xf - 0.05, num, "brass"], [xf - 0.085, num - 0.025, "brass"], [xf - 0.07, num - 0.06, "brass"], ...(jupiter ? [] : [[xf - 0.066, num - 0.075, "panel"] as Station]), [xf - 0.066, 0, "plate"]], 20);
    letter(m, endFace(t, 1, xf - 0.066), 0, e.y - 0.07, e.number, 0.14, 0.005, "plateText", 0.62, 0.17);
  });
}

/** The barrel with its brass bands, the wagon top, and the firebox down between the drivers. */
export function boiler(t: Steam, e: Engine): void {
  const m = t.m;
  const [a, b, r] = e.top;
  m.scope("boiler", () => {
    m.scope("barrel", () => turnX(t, 0, e.y, [[9.06, 0, "black"], [9.06, r, "black"], [8.35, r, "black"], [b, r, "paint"], [a, e.r, "paint"], [e.sb[1], e.r, "paint"]], 28));
    m.scope("boiler bands", () => {
      for (const x of e.bands) { const q = radiusAt(e, x) + 0.008; turnX(t, 0, e.y, [[x + 0.036, q - 0.011, "brass"], [x, q + 0.004, "brass"], [x - 0.036, q - 0.011, "brass"]], 28); }
    });
    m.scope("firebox", () => t.box("black", 7.12, 9.0, 0.66, e.y - 0.3, -0.49, 0.49));
    // the throttle, gauges and fire door on the backhead, seen through the open cab
    m.scope("backhead", () => {
      for (const [z, y, q] of [[0.25, 2.3, 0.075], [-0.25, 2.3, 0.075], [0, 2.42, 0.055]] as const) turnX(t, z, y, [[9.1, 0, "chrome"], [9.1, q, "brass"], [9.05, q, "brass"]], 8);
      t.box("frame", 9.055, 9.1, 1.84, 2.1, -0.2, 0.2);
      m.rod("brass", at(t, 9.05, 2.18, 0), at(t, 9.35, 2.2, 0.1), 0.018, 5);
    });
  });
}

/** Jupiter's funnel, wide as a barn door, on its short neck; No. 119's tall straight pipe under its moulded cap. */
export function stack(t: Steam, e: Engine): void {
  const m = t.m;
  const base = e.y + e.sr - 0.06;
  if (e.livery === "jupiter") {
    m.emit("smoke", at(t, e.stack, 4.56, 0), 0.5);
    m.scope("balloon stack", () => {
      turnY(t, e.stack, 0, [[base, 0.43, "smokebox"], [base + 0.1, 0.41, "smokebox"], [base + 0.13, 0.31, "smokebox"], [3.2, 0.31, "smokebox"], [3.22, 0.335, "smokebox"], [3.27, 0.335, "smokebox"], [4.06, 0.745, "smokebox"], [4.08, 0.775, "smokebox"], [4.13, 0.775, "smokebox"], [4.56, 0.8, "smokebox"], [4.58, 0.815, "smokebox"], [4.62, 0.8, "smokebox"], [4.62, 0.76, "smokebox"], [4.42, 0.72, "soot"], [4.42, 0, "soot"]], 20);
      // the strap that holds the cone's lid
      for (const s of [-1, 1]) m.rod("smokebox", at(t, e.stack + s * 0.84, 4.64, 0), at(t, e.stack + s * 0.62, 3.72, 0), 0.016, 4);
    });
    return;
  }
  m.emit("smoke", at(t, e.stack, 4.56, 0), 0.22);
  m.scope("straight stack", () => turnY(t, e.stack, 0, [
    [base, 0.34, "smokebox"], [base + 0.1, 0.32, "smokebox"], [base + 0.16, 0.25, "smokebox"], [base + 0.19, 0.228, "smokebox"], [4.13, 0.222, "smokebox"], [4.21, 0.26, "smokebox"], [4.26, 0.3, "smokebox"], [4.31, 0.295, "smokebox"],
    [4.37, 0.262, "smokebox"], [4.48, 0.256, "smokebox"], [4.5, 0.285, "smokebox"], [4.55, 0.285, "smokebox"], [4.56, 0.21, "smokebox"], [4.4, 0.2, "soot"], [4.4, 0, "soot"]], 18));
}

/** An open scrollwork bracket of the Jupiter's lamp shelf on side s: chords, a wheel, rings and ties with daylight between. */
export function scrollBracket(t: Steam, s: number): void {
  const m = t.m;
  const z = s * 0.43;
  const [z0, z1] = [z - 0.016, z + 0.016];
  const bar = (a: Pt, b: Pt, h: number) => {
    const [du, dv] = [b[0] - a[0], b[1] - a[1]];
    const l = Math.hypot(du, dv);
    const [nu, nv] = [(-dv / l) * h, (du / l) * h];
    const ring: Pt[] = [[t.X(a[0] + nu), a[1] + nv], [t.X(b[0] + nu), b[1] + nv], [t.X(b[0] - nu), b[1] - nv], [t.X(a[0] - nu), a[1] - nv]];
    m.sweep("livery", "z", ring, z0, ring, z1);
  };
  m.scope("scroll bracket", () => {
    // the foot down the smokebox's shoulder, the top chord forward to the lamp, the lower chord rising to meet it
    const top: Pt[] = [[2.66, 2.2], [2.6, 2.48], [2.48, 2.62], [1.66, 2.645]];
    for (let i = 0; i + 1 < top.length; i++) bar(top[i]!, top[i + 1]!, 0.021);
    bar([2.64, 2.23], [2.38, 2.43], 0.019);
    bar([2.38, 2.43], [1.72, 2.55], 0.017);
    bar([1.66, 2.655], [1.74, 2.54], 0.019);
    const tube = (x: number, y: number, r: number, w: number, n: number) => m.tube("livery", "z", t.X(x), y, r, r - w, z0 - 0.004, z1 + 0.004, n);
    tube(2.46, 2.515, 0.095, 0.022, 8);
    for (const k of [0, 1, 2]) { const a = (k * Math.PI) / 3; bar([2.46 + 0.08 * Math.cos(a), 2.515 + 0.08 * Math.sin(a)], [2.46 - 0.08 * Math.cos(a), 2.515 - 0.08 * Math.sin(a)], 0.008); }
    for (const [x, y, r] of [[2.22, 2.545, 0.052], [2.05, 2.57, 0.042], [1.9, 2.585, 0.034]] as const) tube(x, y, r, 0.016, 5);
    bar([2.135, 2.475], [2.135, 2.62], 0.009);
    bar([1.975, 2.505], [1.975, 2.63], 0.009);
    turnZ(m, t.X(1.76), 2.6, s, [[0.445, 0.03, "lining"], [0.452, 0, "lining"]], 6);
    // the turned posts up to the shelf
    for (const x of [1.72, 2.16]) turnY(t, x, z, [[2.6, 0.028, "livery"], [2.66, 0.028, "livery"], [2.69, 0.045, "livery"], [2.725, 0.03, "livery"]], 6);
  });
}

/** The big square oil headlamp on its flat shelf: on open brackets ahead of the smokebox (Jupiter), on short posts over its front (No. 119). */
export function headlamp(t: Steam, e: Engine): void {
  const m = t.m;
  const jupiter = e.livery === "jupiter";
  const { x: [x0, x1], y: [y0, y1], half } = e.lamp;
  const shelf = jupiter ? { x: [1.45, 2.3], y: [2.725, 2.77], z: 0.5 } : { x: [1.55, 2.5], y: [2.715, 2.755], z: 0.44 };
  m.scope("headlamp", () => {
    m.scope("shelf", () => {
      t.box("brass", shelf.x[0]!, shelf.x[1]!, shelf.y[0]!, shelf.y[1]!, -shelf.z, shelf.z);
      t.box("livery", x0 - 0.05, x1 + 0.05, shelf.y[1]! - 0.004, y0 + 0.004, -half - 0.04, half + 0.04);
    });
    if (jupiter) for (const s of [-1, 1]) scrollBracket(t, s);
    else m.scope("posts", () => { for (const s of [-1, 1]) for (const x of [1.78, 2.28]) t.box("smokebox", x - 0.03, x + 0.03, 2.5, shelf.y[0]! + 0.004, s * 0.2 - 0.025, s * 0.2 + 0.025); });
    const yc = (y0 + y1) / 2;
    const glass = jupiter ? 0.255 : 0.3;
    m.scope("box", () => {
      t.box("livery", x0, x1, y0, y1, -half, half);
      // the drum round the reflector, its rim, and the great lens
      const d = jupiter ? 0.1 : 0.035;
      turnX(t, 0, yc, [[x0 + 0.01, glass + 0.045, "livery"], [x0 - d + 0.02, glass + 0.045, "livery"], [x0 - d + 0.02, glass + 0.05, jupiter ? "panel" : "lining"], [x0 - d, glass + 0.045, jupiter ? "panel" : "livery"], [x0 - d, glass, jupiter ? "panel" : "livery"], [x0 - d + 0.02, glass, "livery"]], 20);
      m.scope("lens", () => turnX(t, 0, yc, [[x0 - d + 0.02, glass, "lampHead"], [x0 - d - 0.005, glass * 0.6, "lampHead"], [x0 - d - 0.015, 0, "lampHead"]], 20));
      // gold leaf: corner sprays and edges on the front and sides, the sides' panels
      const front = endFace(t, 1, x0);
      const corner = (f: Face, u0: number, u1: number, v0: number, v1: number, q: number) => {
        for (const [u, du] of [[u0, 1], [u1, -1]] as const) for (const [v, dv] of [[v0, 1], [v1, -1]] as const) {
          paint(m, "lining", f, [[u, v], [u + du * q, v + dv * q * 0.18], [u + du * q * 0.34, v + dv * q * 0.34]], 0.004);
          paint(m, "lining", f, [[u, v], [u + du * q * 0.34, v + dv * q * 0.34], [u + du * q * 0.18, v + dv * q]], 0.004);
        }
      };
      corner(front, -half + 0.03, half - 0.03, y0 + 0.03, y1 - 0.03, jupiter ? 0.14 : 0.17);
      outline(m, "lining", front, rectPts(-half + 0.015, half - 0.015, y0 + 0.015, y1 - 0.015), 0.01, 0.004);
      for (const s of [-1, 1]) {
        const f = sideFace(t, s, half);
        const xc = (x0 + x1) / 2;
        if (jupiter) {
          corner(f, x0 + 0.03, x1 - 0.03, y0 + 0.03, y1 - 0.03, 0.13);
          paint(m, "lining", f, oval(xc, yc, 0.165, 0.27, 12), 0.004);
          paint(m, "panel", f, oval(xc, yc, 0.147, 0.25, 12), 0.008);
          for (const [v, a] of [[0, 0.055], [0.11, 0.04], [-0.11, 0.04], [0.18, 0.022], [-0.18, 0.022]] as const) paint(m, "lining", f, [[xc - a, yc + v], [xc, yc + v - 0.05], [xc + a, yc + v], [xc, yc + v + 0.05]], 0.012);
        } else {
          outline(m, "lining", f, cutRect(xc - 0.18, xc + 0.18, yc - 0.27, yc + 0.27, 0.04), 0.01, 0.004);
          paint(m, "lining", f, [[xc - 0.07, yc], [xc, yc - 0.11], [xc + 0.07, yc], [xc, yc + 0.11]], 0.004);
          paint(m, "livery", f, [[xc - 0.045, yc], [xc, yc - 0.075], [xc + 0.045, yc], [xc, yc + 0.075]], 0.008);
          t.sideBox("livery", s, x1 - 0.12, x1 - 0.06, yc - 0.05, yc + 0.05, half - 0.01, half + 0.02);
        }
      }
    });
    m.scope("top", () => {
      const xc = (x0 + x1) / 2;
      t.box(jupiter ? "lining" : "livery", x0 - 0.03, x1 + 0.03, y1 - 0.004, y1 + 0.03, -half - 0.03, half + 0.03);
      if (jupiter) {
        const ring = (d: number): Array<[number, number]> => [[t.X(x1 - d), -half + d], [t.X(x0 + d), -half + d], [t.X(x0 + d), half - d], [t.X(x1 - d), half - d]];
        m.loft("livery", ring(0), y1 + 0.026, ring(0.13), y1 + 0.1);
        // the chimney under its strap: a shaped and gilded crest in front, bent back over it
        turnY(t, xc + 0.02, 0, [[y1 + 0.09, 0.085, "livery"], [y1 + 0.26, 0.085, "livery"], [y1 + 0.33, 0.045, "livery"], [y1 + 0.42, 0.045, "smokebox"], [y1 + 0.42, 0, "smokebox"]], 8);
        const xs = x0 + 0.13;
        const crest: Array<[number, number]> = [[0, 0.17], [0.09, 0.14], [0.19, 0.115], [0.29, 0.165], [0.37, 0.15], [0.42, 0.13]];
        for (let i = 0; i + 1 < crest.length; i++) {
          const [[va, a], [vb, b]] = [crest[i]!, crest[i + 1]!];
          m.slab("livery", [at(t, xs, y1 + 0.085 + va, -a), at(t, xs, y1 + 0.085 + va, a), at(t, xs, y1 + 0.085 + vb, b), at(t, xs, y1 + 0.085 + vb, -b)], [-0.018, 0, 0]);
        }
        const f = endFace(t, 1, xs);
        for (const [v, a, b] of [[0.13, 0.05, 0.06], [0.26, 0.075, 0.075], [0.37, 0.04, 0.045]] as const) paint(m, "lining", f, [[-a, y1 + 0.085 + v], [0, y1 + 0.085 + v - b], [a, y1 + 0.085 + v], [0, y1 + 0.085 + v + b]], 0.004);
        const outer: Pt[] = [], inner: Pt[] = [];
        for (let k = 0; k <= 5; k++) { const a = (k * Math.PI) / 5; for (const [l, r] of [[outer, 0.16], [inner, 0.143]] as const) l.push([t.X(xs + 0.159 - r * Math.cos(a)), y1 + 0.503 + r * 0.6 * Math.sin(a)]); }
        outer.push([t.X(xs + 0.319), y1 + 0.085]);
        inner.push([t.X(xs + 0.302), y1 + 0.085]);
        plate(m, "livery", outer, inner, -0.128, 0.128);
      } else {
        // the raised lid and the rolled hood along it, brass urns on the front corners
        t.box("livery", x0 + 0.1, x1 - 0.04, y1 + 0.026, y1 + 0.1, -0.24, 0.24);
        turnX(t, 0, y1 + 0.17, [[x1 - 0.02, 0, "soot"], [x1 - 0.02, 0.15, "livery"], [x0 + 0.14, 0.15, "livery"], [x0 + 0.14, 0, "livery"]], 12);
        turnX(t, 0, y1 + 0.17, [[x0 + 0.17, 0.154, "lining"], [x0 + 0.155, 0.154, "lining"]], 12);
        for (const s of [-1, 1]) {
          turnY(t, x0 + 0.04, s * (half - 0.04), [[y1 + 0.02, 0.07, "livery"], [y1 + 0.12, 0.06, "livery"], [y1 + 0.13, 0.035, "brass"], [y1 + 0.17, 0.035, "brass"], [y1 + 0.24, 0.075, "brass"], [y1 + 0.26, 0.04, "brass"], [y1 + 0.3, 0.02, "brass"], [y1 + 0.32, 0, "brass"]], 8);
        }
      }
    });
    // the flag staffs: Jupiter's on the shelf's corners, No. 119's on the pilot beam
    m.scope("flag staffs", () => {
      for (const s of [-1, 1]) {
        if (jupiter) turnY(t, shelf.x[0]! + 0.05, s * 0.45, [[2.76, 0.022, "brass"], [3.12, 0.018, "brass"], [3.14, 0.026, "turned"], [3.5, 0.02, "turned"], [3.5, 0, "turned"]], 6);
        else turnY(t, PILOT.x0 + 0.12, s * 1.16, [[1.11, 0.05, "brass"], [1.16, 0.05, "brass"], [1.2, 0.028, "brass"], [1.25, 0.045, "turned"], [1.4, 0.026, "turned"], [1.6, 0.05, "turned"], [1.85, 0.032, "turned"], [1.9, 0.045, "turned"], [1.94, 0.026, "brass"], [2.62, 0.022, "brass"], [2.62, 0, "brass"]], 7);
      }
    });
  });
}

// --- along the boiler ------------------------------------------------------------------------

/** The square saddle a dome stands on, its skirt over the boiler's shoulders, lined. */
export function domeBase(t: Steam, x: number, half: number, foot: number, top: number, line: string): void {
  const ring = (d: number): Array<[number, number]> => {
    const [q, c] = [half - d, half * 0.35];
    return [[t.X(x) - q + c, -q], [t.X(x) + q - c, -q], [t.X(x) + q, -q + c], [t.X(x) + q, q - c], [t.X(x) + q - c, q], [t.X(x) - q + c, q], [t.X(x) - q, q - c], [t.X(x) - q, -q + c]];
  };
  t.m.loft("livery", ring(0), foot, ring(0), top - 0.05);
  t.m.loft("livery", ring(0.02), top - 0.052, ring(0.05), top);
  for (const s of [-1, 1]) outline(t.m, line, sideFace(t, s, half), rectPts(x - half * 0.6, x + half * 0.6, top - 0.2, top - 0.065), 0.01, 0.004);
}

/** Jupiter: a blue and gold sand box numbered 60, a brass bottle of a steam dome. No. 119: a maroon sand box under a vermilion crown, a brass drum between mouldings. */
export function domes(t: Steam, e: Engine): void {
  const m = t.m;
  const jupiter = e.livery === "jupiter";
  const x = e.sand;
  m.scope("sand dome", () => {
    if (jupiter) {
      domeBase(t, x, 0.41, 2.3, 2.6, "lining");
      turnY(t, x, 0, [[2.58, 0.36, "livery"], [2.63, 0.34, "lining"], [2.64, 0.31, "livery"], [3.0, 0.31, "livery"], [3.01, 0.33, "lining"], [3.04, 0.38, "livery"], [3.08, 0.385, "livery"], [3.09, 0.36, "lining"], [3.15, 0.3, "livery"], [3.24, 0.19, "livery"], [3.27, 0.09, "livery"], [3.3, 0.06, "lining"], [3.34, 0.065, "livery"], [3.39, 0.04, "livery"], [3.43, 0, "lining"]], 16);
      for (const s of [-1, 1]) {
        const f = sideFace(t, s, 0.312);
        letter(m, f, x, 2.73, e.number, 0.19, 0.004);
        for (const k of [-1, 1]) {
          // the leaf sprays either side of the number, bent round the drum
          const q = (a: number, v: number): Vec3 => [t.X(x) + 0.314 * Math.sin(a * k), v, s * 0.314 * Math.cos(a)];
          for (const v of [2.74, 2.84]) fan(m, "lining", [q(0.5, v), q(0.72, v - 0.05), q(0.95, v), q(0.72, v + 0.05)], [Math.sin(0.72 * k), 0, s * Math.cos(0.72)]);
        }
      }
      return;
    }
    domeBase(t, x, 0.42, 2.34, 2.7, "pilotLine");
    turnY(t, x, 0, [[2.68, 0.37, "livery"], [2.73, 0.34, "livery"], [2.75, 0.31, "livery"], [3.16, 0.3, "livery"], [3.18, 0.33, "livery"], [3.23, 0.38, "livery"], [3.27, 0.38, "livery"], [3.28, 0.34, "panel"], [3.35, 0.325, "panel"], [3.42, 0.26, "panel"], [3.47, 0.15, "livery"], [3.49, 0.08, "livery"], [3.52, 0.04, "brass"], [3.56, 0.055, "brass"], [3.61, 0.04, "brass"], [3.65, 0, "brass"]], 16);
    for (const s of [-1, 1]) {
      // the landscape medallion in its gold wreath
      const f = sideFace(t, s, 0.314);
      paint(m, "lining", f, oval(x, 2.96, 0.14, 0.17, 10), 0.002);
      paint(m, "tyreFace", f, oval(x, 2.96, 0.1, 0.125, 10), 0.006);
      paint(m, "sash", f, [[x - 0.09, 2.95], [x - 0.07, 2.88], [x + 0.07, 2.88], [x + 0.09, 2.95], [x + 0.02, 3.03]], 0.01);
    }
  });
  m.scope("steam dome", () => {
    const d = e.steam;
    if (jupiter) {
      domeBase(t, d, 0.44, 2.34, 2.66, "lining");
      turnY(t, d, 0, [[2.64, 0.4, "brass"], [2.69, 0.4, "brass"], [2.72, 0.37, "brass"], [3.2, 0.365, "brass"], [3.3, 0.335, "brass"], [3.38, 0.27, "brass"], [3.42, 0.245, "brass"], [3.45, 0.26, "brass"], [3.48, 0.3, "brass"], [3.51, 0.29, "brass"], [3.51, 0, "livery"]], 18);
      turnY(t, d, 0, [[3.5, 0.03, "brass"], [3.6, 0.03, "brass"], [3.62, 0.075, "brass"], [3.65, 0.05, "brass"], [3.67, 0.06, "brass"], [3.84, 0.06, "brass"], [3.86, 0.02, "brass"], [3.94, 0.012, "brass"], [3.94, 0, "brass"]], 8);
      // the whistle's lever back to the cab
      m.rod("livery", at(t, d + 0.02, 3.57, 0), at(t, d + 0.5, 3.53, 0.12), 0.014, 4);
      return;
    }
    domeBase(t, d, 0.5, 2.42, 2.76, "pilotLine");
    turnY(t, d, 0, [[2.74, 0.47, "brass"], [2.79, 0.48, "brass"], [2.83, 0.43, "brass"], [2.86, 0.405, "brass"], [3.26, 0.4, "brass"], [3.28, 0.43, "brass"], [3.33, 0.47, "brass"], [3.38, 0.465, "brass"], [3.4, 0.42, "brass"], [3.5, 0.395, "brass"], [3.58, 0.32, "brass"], [3.61, 0.24, "brass"], [3.64, 0.24, "brass"], [3.67, 0.26, "brass"], [3.69, 0.12, "brass"], [3.71, 0, "brass"]], 16);
    turnY(t, d, 0, [[3.68, 0.03, "brass"], [3.82, 0.025, "brass"], [3.85, 0.075, "brass"], [3.89, 0.04, "brass"], [3.92, 0.07, "smokebox"], [4.12, 0.07, "smokebox"], [4.14, 0.025, "smokebox"], [4.24, 0.012, "smokebox"], [4.24, 0, "smokebox"]], 8);
  });
}

/** The bell between turned brass posts (Jupiter) or in a maroon casting of scrolls (No. 119). */
export function bell(t: Steam, e: Engine): void {
  const m = t.m;
  const x = e.bell, base = e.y + e.r - 0.05;
  m.scope("bell", () => {
    const y = e.livery === "jupiter" ? 2.93 : 2.84;
    turnY(t, x, 0, [[y, 0, "soot"], [y, 0.175, "bellMetal"], [y + 0.03, 0.17, "bellMetal"], [y + 0.1, 0.125, "bellMetal"], [y + 0.28, 0.1, "bellMetal"], [y + 0.33, 0.06, "bellMetal"], [y + 0.36, 0.035, "smokebox"], [y + 0.44, 0.035, "brass"], [y + 0.47, 0.06, "brass"], [y + 0.52, 0.06, "brass"], [y + 0.56, 0, "brass"]], 14);
    const yoke = e.livery === "jupiter" ? "smokebox" : "livery";
    for (const s of [-1, 1]) {
      m.rod(yoke, at(t, x, y + 0.38, s * 0.03), at(t, x, y + 0.3, s * 0.17), 0.018, 5);
      m.rod(yoke, at(t, x, y + 0.3, s * 0.17), at(t, x, y + 0.24, s * 0.25), 0.018, 5);
      if (e.livery === "jupiter") {
        turnY(t, x, s * 0.25, [[base - 0.02, 0.055, "smokebox"], [base + 0.08, 0.05, "smokebox"], [base + 0.1, 0.028, "brass"], [base + 0.22, 0.045, "brass"], [base + 0.36, 0.024, "brass"], [base + 0.5, 0.042, "brass"], [base + 0.68, 0.02, "brass"], [base + 0.73, 0.04, "brass"], [base + 0.8, 0, "brass"]], 7);
      } else {
        // each cheek of the yoke: S scrolls leaning together, standing in the x-y plane
        const S: Pt[] = [[0.13, 0.13], [0.15, 0.06], [0.22, 0.05], [0.27, 0.11], [0.24, 0.2], [0.13, 0.27], [0.08, 0.36], [0.12, 0.46], [0.2, 0.48], [0.24, 0.42], [0.2, 0.36]];
        for (const k of [-1, 1]) {
          const ribbon = (h: number): Pt[] => S.map(([u, v], i) => {
            const [a, b] = [S[Math.max(0, i - 1)]!, S[Math.min(S.length - 1, i + 1)]!];
            const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
            return [t.X(x + k * (u - ((b[1] - a[1]) / l) * h)), base + v + ((b[0] - a[0]) / l) * h];
          });
          plate(m, "livery", ribbon(0.023), ribbon(-0.023), s * 0.27 - 0.018, s * 0.27 + 0.018);
        }
        m.rod("livery", at(t, x, base - 0.02, s * 0.27), at(t, x, base + 0.5, s * 0.27), 0.02, 5);
        m.rod("livery", at(t, x - 0.25, base + 0.02, s * 0.26), at(t, x + 0.25, base + 0.02, s * 0.26), 0.02, 5);
      }
    }
    // the ringing arm
    m.rod(yoke, at(t, x, y + 0.24, 0.25), at(t, x + 0.04, y + 0.46, 0.33), 0.014, 4);
  });
}
