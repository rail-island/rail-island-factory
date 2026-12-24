// The Rocket's boiler, chimney and firebox (rocket.ts), for both versions: as
// built, a lagged barrel in brass bands, the white chimney carried down past the
// boiler's front plate to a low black bowl of a smokebox, a mercury gauge beside
// it, a copper dome and safety valve; rebuilt, a plain iron barrel with a
// smokebox drum of its own size ahead of it and a thin black chimney.
// What each photograph shows: assets/rocket/SOURCES.md.

import { ngon } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt, Steam } from "./steamParts.ts";
import { mirrored } from "./steamParts.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { FIREBOX, ROCKET, cylinderAxis, isRebuilt, pipe, rod, stud, studRing, type V } from "./rocketKit.ts";

const B = ROCKET.boiler;
/** The barrel's facets: one a lagging plank. */
const PLANKS = 28;

/** The brass name plate on side s, its black letters in a black line. */
function namePlate(t: Steam, s: number): void {
  const m = t.m;
  const [x, y, half, up] = [1.07, 1.6, 0.225, 0.075];
  const z = B.r + 0.014;
  m.scope("name plate", () => {
    t.sideBox("plate", s, x - half, x + half, y - up, y + up, B.r - 0.02, z);
    const [h, w, gap] = [0.085, 0.052, 0.014];
    const u0 = t.X(x) + (s > 0 ? -1 : 1) * (strokeWidth("ROCKET", w, gap) / 2);
    m.facets("plateText", strokeText("ROCKET", u0, y - h / 2, h, w, gap, s < 0, 0.0155).map(([u, q]): Vec3 => [u, q, s * (z + 0.003)]), [0, 0, s]);
    const line = (x0: number, x1: number, y0: number, y1: number) => t.sideBox("plateText", s, x0, x1, y0, y1, z - 0.004, z + 0.002);
    for (const k of [-1, 1]) {
      line(x - half + 0.012, x + half - 0.012, y + k * (up - 0.013) - 0.002, y + k * (up - 0.013) + 0.002);
      line(x + k * (half - 0.012) - 0.002, x + k * (half - 0.012) + 0.002, y - up + 0.013, y + up - 0.013);
    }
  });
}

/** The barrel, its planks or seams, bands, flanges with their rivets and the name plates. */
function barrel(t: Steam, v: V): void {
  const m = t.m;
  const rebuilt = isRebuilt(v);
  const x0 = rebuilt ? 0.66 : B.x0;
  m.scope("barrel", () => t.cylX("paint", x0, B.x1 + 0.01, 0, B.y, B.r, PLANKS, false));
  if (!rebuilt) {
    // the joints between the planks, along the facets' edges
    m.scope("lagging", () => {
      for (let k = 0; k < PLANKS; k++) {
        const a = ((k + 0.5) / PLANKS) * Math.PI * 2;
        const [c, s] = [Math.cos(a), Math.sin(a)];
        const at = (x: number, w: number): Vec3 => [t.X(x), B.y + (B.r + 0.0025) * s + w * c, (B.r + 0.0025) * c - w * s];
        m.slab("groove", [at(x0, -0.0045), at(B.x1, -0.0045), at(B.x1, 0.0045), at(x0, 0.0045)], [0, -0.012 * s, -0.012 * c]);
      }
    });
  }
  m.scope("boiler bands", () => {
    const bands: Pt[] = rebuilt ? [[1.5, 0.05]] : [[0.65, 0.06], [1.42, 0.05], [2.34, 0.06]];
    for (const [x, w] of bands) t.cylX("band", x - w / 2, x + w / 2, 0, B.y, B.r + 0.012, PLANKS, false);
  });
  m.scope("flanges", () => {
    if (!rebuilt) {
      t.cylX("smokebox", B.x0 - 0.025, B.x0 + 0.02, 0, B.y, B.r + 0.05, PLANKS);
      studRing(t, "rivet", 1, B.x0 - 0.025, B.y, B.r + 0.02, 32);
    }
    t.cylX("smokebox", B.x1 - 0.005, B.x1 + 0.03, 0, B.y, B.r + 0.05, PLANKS);
    studRing(t, "rivet", -1, B.x1 + 0.03, B.y, B.r + 0.02, 32);
  });
  // high on the flank ahead of the cylinder frame, under the exhaust pipe
  for (const s of [-1, 1]) namePlate(t, s);
}

/** As built: the bowl under the chimney's foot, a quarter of an ellipsoid against the front plate. */
function bowl(t: Steam): void {
  const m = t.m;
  const X = t.X(B.x0 - 0.02);
  const top = B.y + 0.02;
  const ring = (k: number): Ring => {
    const out: Ring = [];
    // the round half looks forward; wound as ngon winds
    for (let i = 0; i <= 12; i++) {
      const a = Math.PI / 2 - (i / 12) * Math.PI;
      out.push([X + 0.4 * k * Math.cos(a), -0.42 * k * Math.sin(a)]);
    }
    return out.reverse();
  };
  m.scope("smokebox", () => {
    const rows: Pt[] = [[1, 0.02], [0.92, 0.35], [0.76, 0.6], [0.5, 0.8], [0.2, 0.92]];
    for (const [i, r] of rows.entries()) {
      if (i + 1 === rows.length) break;
      const below = rows[i + 1]!;
      m.loft("smokebox", ring(below[0]), top - 0.5 * below[1], ring(r[0]), top - 0.5 * r[1], i === 0);
    }
    m.cap("smokebox", ring(0.2), top - 0.46, false);
    // the rim the chimney is bolted to
    m.loft("smokebox", ring(1.03), top - 0.012, ring(1.03), top + 0.022, true);
    m.cap("smokebox", ring(1.03), top - 0.012, false);
  });
}

/** The tube's riveted joints. */
function seams(t: Steam, mat: string, x: number, r: number, ys: number[]): void {
  const X = t.X(x);
  t.m.scope("joints", () => {
    for (const y of ys) {
      t.m.prism(mat, ngon(24, r + 0.007, 0, X, 0), y - 0.022, y + 0.022, true);
      t.m.cap(mat, ngon(24, r + 0.007, 0, X, 0), y - 0.022, false);
      for (let k = 0; k < 16; k++) {
        const a = ((k + 0.5) / 16) * Math.PI * 2;
        stud(t, mat, [x - (r + 0.006) * Math.cos(a), y, (r + 0.006) * Math.sin(a)], [Math.cos(a), 0, Math.sin(a)], 0.011, 0.01);
      }
    }
  });
}

/** As built: the tall white tube from the bowl to its crown of leaves, the stays and the mercury gauge. */
function tallChimney(t: Steam, v: V): void {
  const m = t.m;
  const x = v.chimneyX;
  const r = v.chimneyR;
  const X = t.X(x);
  const lip = v.chimneyTop - 0.25;
  m.emit("smoke", [X, lip, 0], r);
  m.scope("chimney", () => {
    m.scope("stack", () => m.prism("white", ngon(24, r, 0, X, 0), B.y + 0.03, lip - 0.03, false));
    seams(t, "white", x, r, [2.25, 2.98]);
    m.scope("crown", () => {
      const band = ngon(24, r + 0.012, 0, X, 0);
      m.prism("white", band, lip - 0.05, lip + 0.02, false);
      m.cap("white", band, lip - 0.05, false);
      m.cap("smokebox", band, lip + 0.02, true);
      // twelve leaves on the band, broadest below their middle, leaning outward to their tips
      for (let k = 0; k < 12; k++) {
        const a = ((k + 0.5) / 12) * Math.PI * 2;
        const [c, q] = [Math.cos(a), Math.sin(a)];
        const at = (up: number, w: number): Vec3 => {
          const out = r + 0.006 + 0.085 * up;
          return [X + out * c - w * q, lip + (v.chimneyTop - lip) * up, out * q + w * c];
        };
        m.slab("white", [at(0, -0.024), at(0.45, -0.047), at(0.74, -0.034), at(1, 0), at(0.74, 0.034), at(0.45, 0.047), at(0, 0.024)], [-0.012 * c, 0, -0.012 * q]);
      }
    });
    m.scope("stays", () => {
      for (const s of [-1, 1]) {
        // back to the cylinder frame's shoulder, and from the front plate down to the crossbar
        t.box("white", x - 0.04, x + 0.04, 3.17, 3.27, s * (r - 0.02), s * (r + 0.034));
        pipe(t, "black", [[x, 3.22, s * (r + 0.02)], [x + 0.12, 3.22, s * (r + 0.06)], [2.02, 2.0, s * 0.55]], 0.016, 1);
        rod(t, "black", [B.x0 - 0.02, 1.62, s * 0.5], [0.04, 0.92, s * 0.46], 0.014);
      }
    });
    m.scope("mercury gauge", () => {
      // two thin tubes up the left front of the chimney to a glass in a narrow case
      const z = -(r + 0.05);
      for (const dx of [0, 0.05]) rod(t, "white", [x - 0.1 + dx, 0.94, z], [x - 0.1 + dx, 3.0, z], 0.011, 6);
      t.box("white", x - 0.12, x - 0.03, 3.0, 3.52, z - 0.02, z + 0.02);
      for (const y of [1.75, 2.62, 3.1]) t.box("white", x - 0.12, x - 0.03, y - 0.02, y + 0.02, z - 0.014, -r * 0.7);
    });
  });
}

/** As rebuilt: the smokebox drum ahead of the barrel with its ash box, front plate and bars, the thin black chimney and its hoop. */
function rebuiltFront(t: Steam, v: V): void {
  const m = t.m;
  const x = v.chimneyX;
  const r = v.chimneyR;
  const X = t.X(x);
  const [x0, x1] = [0.2, 0.68];
  m.scope("smokebox", () => {
    t.cylX("smokebox", x0, x1, 0, B.y, B.r + 0.02, PLANKS);
    t.cylX("band", x1 - 0.06, x1 + 0.01, 0, B.y, B.r + 0.032, PLANKS);
    studRing(t, "rivet", 1, x0, B.y, B.r - 0.015, 32);
    // the ash box between the wheels
    t.box("smokebox", x0 + 0.012, 0.6, 0.56, 1.3, -0.4, 0.4);
    // the door's two bars with their eyes, and the three straps over it
    for (const [y, half] of [[1.5, 0.34], [1.27, 0.29]]) {
      rod(t, "rivet", [x0 - 0.02, y!, -half!], [x0 - 0.02, y!, half!], 0.013);
      for (const z of [-half!, half!]) t.cylX("rivet", x0 - 0.036, x0 + 0.005, z, y!, 0.026, 8);
    }
    for (const z of [-0.24, 0, 0.24]) t.box("rivet", x0 - 0.012, x0 + 0.005, 1.68, 1.8, z - 0.035, z + 0.035);
  });
  const tube = v.chimneyTop - 0.16;
  m.emit("smoke", [X, tube, 0], r);
  m.scope("chimney", () => {
    m.scope("stack", () => {
      m.prism("smokebox", ngon(24, r, 0, X, 0), B.y + B.r - 0.05, tube, true);
      m.prism("smokebox", ngon(24, r + 0.05, 0, X, 0), B.y + B.r - 0.05, B.y + B.r + 0.045, true);
    });
    seams(t, "smokebox", x, r, [2.95]);
    m.scope("hoop", () => {
      // a wire ring on four curved arms over the mouth
      const R = 0.32;
      for (let k = 0; k < 20; k++) {
        const [a, b] = [(k / 20) * Math.PI * 2, ((k + 1) / 20) * Math.PI * 2];
        rod(t, "black", [x + R * Math.cos(a), v.chimneyTop - 0.012, R * Math.sin(a)], [x + R * Math.cos(b), v.chimneyTop - 0.012, R * Math.sin(b)], 0.011, 4);
      }
      for (const a of [Math.PI / 4, (Math.PI * 3) / 4, (Math.PI * 5) / 4, (Math.PI * 7) / 4]) {
        const at = (rad: number, y: number): Vec3 => [x + rad * Math.cos(a), y, rad * Math.sin(a)];
        pipe(t, "black", [at(r - 0.01, tube - 0.12), at(r + 0.02, tube + 0.09), at(R, v.chimneyTop - 0.012)], 0.01, 1, 4);
      }
    });
  });
}

/** The copper dome, the lock-up valve in its copper case and the weighted safety valve behind it (as built). */
function mountings(t: Steam): void {
  const m = t.m;
  const top = B.y + B.r;
  m.scope("dome", () => {
    const X = t.X(0.98);
    t.cylY("brass", 0.98, 0, top - 0.05, top + 0.035, 0.17, 20);
    t.cylY("copper", 0.98, 0, top + 0.03, top + 0.15, 0.145, 20, false);
    const rows = [0, 0.35, 0.65, 0.88, 1].map((k): Pt => [0.145 * Math.sqrt(1 - k * k * 0.985), top + 0.15 + 0.14 * k]);
    for (let i = 0; i + 1 < rows.length; i++) m.loft("copper", ngon(20, rows[i]![0], 0, X, 0), rows[i]![1], ngon(20, rows[i + 1]![0], 0, X, 0), rows[i + 1]![1], i + 2 === rows.length);
  });
  m.scope("safety valves", () => {
    t.cylY("brass", 1.72, 0, top - 0.05, top + 0.03, 0.12, 16);
    t.cylY("copper", 1.72, 0, top, top + 0.29, 0.095, 16, false);
    t.cylY("copper", 1.72, 0, top + 0.27, top + 0.3, 0.103, 16);
    t.m.cap("copper", ngon(16, 0.103, 0, t.X(1.72), 0), top + 0.27, false);
    // the lever valve: its seat, the lever and the round weight at its end
    t.cylY("black", 2.0, 0, top - 0.05, top + 0.1, 0.05, 10);
    t.box("steel", 1.95, 2.33, top + 0.1, top + 0.125, -0.014, 0.014);
    t.cylY("black", 2.3, 0, top + 0.04, top + 0.1, 0.07, 12);
    t.m.cap("black", ngon(12, 0.07, 0, t.X(2.3), 0), top + 0.04, false);
  });
}

/** The exhaust pipes of the 1829 engine, along the barrel's shoulders into the chimney's flanks. */
function exhaust(t: Steam, v: V): void {
  t.m.scope("exhaust pipes", () => {
    for (const s of [-1, 1]) {
      pipe(t, "copper", [[2.32, 1.86, s * 0.6], [2.12, 1.84, s * 0.49], [0.72, 1.84, s * 0.49], [v.chimneyX + 0.02, 1.84, s * (v.chimneyR - 0.02)]], 0.034, 2, 8);
    }
  });
}

/** The firebox: black plate on stays and rivets, its door, the copper water pipes to the boiler, the regulator. */
function firebox(t: Steam, v: V): void {
  const m = t.m;
  const f = ROCKET.firebox;
  const rebuilt = isRebuilt(v);
  const sec = mirrored(FIREBOX);
  m.scope("firebox", () => {
    t.section("black", f.x0, f.x1, sec);
    // the back plate's flange, its rivets following the arch
    t.section("smokebox", f.x1 - 0.05, f.x1 + 0.015, sec.map(([z, y]): Pt => [z * 1.03, y + (y > 1 ? 0.015 : -0.006)]));
    const arch: Pt[] = [];
    for (let k = 0; k < 8; k++) arch.push([0.45, 0.64 + k * 0.085]);
    for (const p of [[0.43, 1.33], [0.385, 1.42], [0.32, 1.5], [0.235, 1.555], [0.14, 1.59], [0.045, 1.605]]) arch.push([p[0]!, p[1]!]);
    for (const s of [-1, 1]) {
      for (const [z, y] of arch) stud(t, "rivet", [f.x1 + 0.015, y, s * z], [-1, 0, 0], 0.016, 0.014);
      // the stays' heads over the side plates
      for (let i = 0; i < 6; i++) for (let j = 0; j < 7; j++) stud(t, "rivet", [f.x0 + 0.07 + i * 0.088, 0.66 + j * 0.095, s * 0.47], [0, 0, s], 0.014, 0.013);
    }
    t.box("black", f.x0 + 0.03, f.x1 - 0.03, 0.42, 0.565, -0.4, 0.4);
  });
  m.scope("fire door", () => {
    const X = t.X(f.x1 + 0.015);
    const door: Vec3[] = [[X - 0.022, 1.02, -0.17], [X - 0.022, 1.02, 0.17]];
    for (let k = 0; k <= 6; k++) door.push([X - 0.022, 1.2 + 0.17 * Math.sin((k / 6) * Math.PI), 0.17 * Math.cos((k / 6) * Math.PI)]);
    m.slab("smokebox", door, [0.03, 0, 0]);
    for (const y of [1.08, 1.21]) t.box("rivet", f.x1 + 0.03, f.x1 + 0.046, y - 0.014, y + 0.014, -0.2, 0.13);
    t.box("steel", f.x1 + 0.03, f.x1 + 0.055, 1.13, 1.16, 0.1, 0.21);
  });
  m.scope("water pipes", () => {
    for (const s of [-1, 1]) {
      t.box("copper", f.x0 + 0.1, f.x0 + 0.2, 0.7, 0.8, s * 0.465, s * 0.482);
      pipe(t, "copper", [[f.x0 + 0.15, 0.75, s * 0.47], [f.x0 + 0.13, 0.75, s * 0.56], [2.06, 0.75, s * 0.56], [1.98, 0.82, s * 0.4], [1.98, 1.12, s * 0.3]], 0.03, 2, 8);
      // the boiler's rear feet on the frame
      t.cylY("black", 2.28, s * 0.28, 0.9, 1.16, 0.05, 10);
      t.box("black", 2.18, 2.38, ROCKET.frameTop - 0.05, ROCKET.frameTop + 0.02, s * 0.17, s * 0.56);
    }
    // two elbows from the crown up into the boiler's end
    for (const s of [-1, 1]) pipe(t, "copper", [[2.62, 1.58, s * 0.08], [2.62, 1.76, s * 0.08], [2.42, 1.78, s * 0.08]], 0.034, 2, 8);
  });
  m.scope("regulator", () => {
    t.cylY(rebuilt ? "rivet" : "brass", 2.55, 0, 1.8, 1.98, 0.06, 10);
    t.m.cap(rebuilt ? "rivet" : "brass", ngon(10, 0.06, 0, t.X(2.55), 0), 1.8, false);
    t.cylX(rebuilt ? "rivet" : "brass", 2.42, 2.55, 0, 1.9, 0.045, 10);
    rod(t, "steel", [2.55, 1.995, 0], [2.86, 2.0, -0.16], 0.013);
    // the pipes to the two cylinders' steam chests, over the firebox and out
    for (const s of [-1, 1]) {
      const end = cylinderAxis(v, 1.92, rebuilt ? 0.24 : -0.1);
      const mid: Vec3 = [2.62, 1.76, s * 0.42];
      pipe(t, "copper", [[2.55, 1.88, s * 0.03], [2.57, 1.9, s * 0.22], mid, [end[0], end[1] + (rebuilt ? 0.02 : 0), s * (rebuilt ? 0.92 : 0.88)]], 0.032, 2, 8);
    }
  });
}

/** Everything on the frame that stands still but the cylinders' own parts. */
export function drawBoiler(t: Steam, v: V): void {
  t.m.scope("boiler", () => {
    barrel(t, v);
    if (isRebuilt(v)) return;
    mountings(t);
    exhaust(t, v);
    bowl(t);
  });
  if (isRebuilt(v)) rebuiltFront(t, v);
  else tallChimney(t, v);
  firebox(t, v);
}
