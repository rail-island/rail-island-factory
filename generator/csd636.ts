// The CSD 636.0, a (1'C)C h4v compound Mallet: the six engines of the Hungarian class 601
// (MAVAG, 1914-21) that stayed in Czechoslovakia as 636.001 - 006. Black: a dished door
// held by handled dogs, a chimney and two domes of one height, the twin drums of the feed
// water purifier under one hood, the board high along the boiler over the wheels, and two
// engines under it, the front one's low-pressure cylinders far the larger. Each engine
// turns with its cylinders, motion and, in front, the exhaust column to the smokebox
// (steamLoco.ts turningUnits). Its tender is csd636Tender.ts.
//
// No photograph of an engine under its CSD number was found: the shapes are the class's as
// Hungary, Yugoslavia and Romania photographed it, the number and its plates an assumption
// (assets/steam-636/SOURCES.md). Lengths are from the MAV type drawing of 601,058 - 060
// (67 px/m, checked by its figures), what it leaves out from five photographs whose
// cameras were solved on the wheels:
//   axles 1.624, 4.074, 5.774, 7.474, 10.124, 11.824 and 13.524 m, wheels 950 and 1,440;
//   cylinders 2.24 - 3.22 and 8.24 - 9.38; boiler axis 3.12, radius 0.925, firebox crown
//   4.3; door 1.65, chimney 2.754, domes 3.78 and 5.355, purifier 6.38 - 7.72, all 4.65
//   high; board at 2.3; cab 12.1 - 14.32, its roof to 15.2.
// See docs/models/recognisable-steam.md.
//
// Every length is in metres along the locomotive from its front buffer heads,
// y up from the rail top, z to its right.

import { couplingAndHose, csdNumberPlate, csdPalette, doorX, onEnd, type SmokeboxDoor } from "./csdSteamParts.ts";
import { hoop, line, lying, onSide, panel, pipe, sheet, turned, type Place } from "./fr241pParts.ts";
import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { LocoSpec } from "./steamLoco.ts";
import { mirrored, type Pt, type Steam } from "./steamParts.ts";

export const CSD636_NUMBER = "636.001";

/** Where the engine ends and its tender begins: under the end of the cab's roof. */
export const CSD636_JOINT = 15.2;
/** The second engine stands this far behind the first. */
const PITCH = 6.05;
const LEAD = 1.624;
const COUPLED = [4.074, 5.774, 7.474, 10.124, 11.824, 13.524];

const BEAM = 0.66;
const PLATFORM = 1.2;
const BOARD = { x0: 1.76, x1: 12.12, y: 2.3, half: 1.38 };

const DOOR: SmokeboxDoor = { x: 1.81, y: 3.12, ring: 0.94, r: 0.84, dish: 0.16 };
/** Smokebox end, barrel, the crown rising to the firebox: (x, axis, radius). */
const BARREL: Array<{ x: number; y: number; r: number }> = [
  { x: 4.55, y: 3.125, r: 0.925 },
  { x: 8.26, y: 3.125, r: 0.925 },
  { x: 10.33, y: 3.19, r: 1.11 },
  { x: 12.13, y: 3.19, r: 1.11 },
];
const N = 22;
const circle = (y: number, r: number): Ring => ngon(N, r, 0, 0, y);

function barrelAt(x: number): { y: number; r: number } {
  if (x <= BARREL[0]!.x) return { y: DOOR.y, r: DOOR.ring };
  for (let i = 1; i < BARREL.length; i++) {
    const [a, b] = [BARREL[i - 1]!, BARREL[i]!];
    if (x > b.x) continue;
    const k = (x - a.x) / (b.x - a.x);
    return { y: a.y + k * (b.y - a.y), r: a.r + k * (b.r - a.r) };
  }
  return BARREL.at(-1)!;
}
/** The boiler's half width at (x, y). */
const skin = (x: number, y: number): number => { const b = barrelAt(x); return Math.sqrt(Math.max(0.01, b.r ** 2 - (y - b.y) ** 2)); };

/** Small rivet heads: three-sided pyramids on a face through `at` that looks along `n`. */
export function rivets(m: MeshBuilder, mt: string, at: Place, pts: readonly Pt[], n: Vec3, r = 0.014, h = 0.012): void {
  const out: Vec3[] = [];
  for (const [u, v] of pts) {
    const q = ([[0, r], [-r * 0.87, -r / 2], [r * 0.87, -r / 2]] as Pt[]).map(([a, b]) => at([u + a, v + b]));
    const c = at([u, v]);
    const tip: Vec3 = [c[0] + n[0] * h, c[1] + n[1] * h, c[2] + n[2] * h];
    for (let i = 0; i < 3; i++) out.push(q[i]!, q[(i + 1) % 3]!, tip);
  }
  m.facets(mt, out, n);
}

/** A turned face looking to the front: rings (radius, x) from the back forward, closed by a disc. */
function faced(t: Steam, mt: string, z: number, y: number, rows: readonly Pt[], n: number, disc = true): void {
  const c = (r: number): Ring => ngon(n, r, Math.PI / n, z, y);
  for (let i = 0; i + 1 < rows.length; i++) hoop(t, mt, rows[i]![1], c(rows[i]![0]), rows[i + 1]![1], c(rows[i + 1]![0]));
  const [r, x] = rows.at(-1)!;
  if (disc) sheet(t, mt, onEnd(t, 1, x), c(r) as Pt[], [1, 0, 0]);
}

// --- the boiler ---------------------------------------------------------------------------------

function smokebox(t: Steam): void {
  const m = t.m;
  const { x, y, r, ring } = DOOR;
  const c = (k: number) => circle(y, k);
  m.scope("smokebox", () => {
    hoop(t, "smokebox", x, c(ring), BARREL[0]!.x, circle(3.123, 0.94));
    hoop(t, "smokebox", x, c(ring), x - 0.012, c(r - 0.03));
    // the riveted waist line, the bolts round the front ring
    for (const s of [-1, 1]) {
      const at: Place = ([u, v]) => [t.X(u), v, s * skin(u, v)];
      const row = (v: number, n: number, d: number) => Array.from({ length: n }, (_, i): Pt => [2.04 + d + (i * 2.4) / n, v]);
      rivets(m, "strap", at, [...row(2.84, 11, 0), ...row(2.76, 11, 0.11)], [0, 0, s], 0.018, 0.014);
    }
    for (let k = 0; k < 18; k++) {
      const [bx, a] = [1.89, ((k + 0.5) / 18) * Math.PI * 2];
      const P = (dx: number, da: number, h: number): Vec3 => [t.X(bx + dx), y + (ring + h) * Math.sin(a + da), (ring + h) * Math.cos(a + da)];
      const q = [P(-0.02, 0, -0.004), P(0.012, 0.02, -0.004), P(0.012, -0.02, -0.004)];
      const n: Vec3 = [0, Math.sin(a), Math.cos(a)];
      const tri: Vec3[] = [];
      for (let i = 0; i < 3; i++) tri.push(q[i]!, q[(i + 1) % 3]!, P(0, 0, 0.016));
      m.facets("strap", tri, n);
    }
  });
  m.scope("smokebox door", () => {
    const rows = [1, 0.72, 0.3];
    hoop(t, "door", x + 0.01, c(r), doorX(DOOR, r), c(r));
    for (let i = 0; i + 1 < rows.length; i++) hoop(t, "door", doorX(DOOR, rows[i]! * r), c(rows[i]! * r), doorX(DOOR, rows[i + 1]! * r), c(rows[i + 1]! * r), i + 2 === rows.length);
    const at = (z: number, dy: number, off = 0.012): Vec3 => [t.X(doorX(DOOR, Math.hypot(z, dy)) - off), y + dy, z];
    // two riveted straps to the hinges on the engine's left
    for (const [dy, z1] of [[0.38, 0.04], [-0.42, 0.02]] as const) {
      const zs = [z1, -0.38, -0.72];
      for (let i = 0; i + 1 < zs.length; i++) m.slab("strap", [at(zs[i]!, dy - 0.045, 0.016), at(zs[i + 1]!, dy - 0.045, 0.016), at(zs[i + 1]!, dy + 0.045, 0.016), at(zs[i]!, dy + 0.045, 0.016)], [-0.03, 0, 0]);
      m.slab("strap", [[t.X(x - 0.07), y + dy - 0.045, -0.71], [t.X(x - 0.05), y + dy - 0.045, -0.99], [t.X(x - 0.05), y + dy + 0.045, -0.99], [t.X(x - 0.07), y + dy + 0.045, -0.71]], [-0.03, 0, 0]);
      m.rod("strap", [t.X(x - 0.03), y + dy - 0.11, -0.95], [t.X(x - 0.03), y + dy + 0.11, -0.95], 0.03, 5);
      rivets(m, "fitting", ([z, v]) => at(z, v, 0.017), [-0.02, -0.17, -0.32, -0.47, -0.6].map((z): Pt => [z, dy]), [1, 0, 0], 0.02, 0.016);
    }
    // the ring handle on the right, the latch in the middle, the foot rail below
    line(t, "fitting", ([z, v]) => at(z, v, 0.05), [1, 0, 0], ngon(6, 0.055, 0, 0.56, 0.05) as Pt[], 0.02, { closed: true });
    m.rod("fitting", at(0.5, 0.05, -0.02), at(0.5, 0.05, 0.06), 0.02, 4);
    m.rod("fitting", at(0.08, 0.42, -0.02), at(0.08, 0.42, 0.07), 0.04, 6);
    m.rod("fitting", at(0.12, 0.43, 0.06), at(-0.08, 0.4, 0.06), 0.016, 4);
    // the dogs: a clamp over the rim, its long handle standing off
    for (let i = 0; i < 13; i++) {
      const a = Math.PI + ((i + 0.5) / 13) * Math.PI * 2;
      const P = (rr: number, off: number, w = 0): Vec3 => [t.X(x - off), y + rr * Math.sin(a) + w * Math.cos(a), rr * Math.cos(a) - w * Math.sin(a)];
      if (Math.cos(a) < -0.9 && Math.abs(Math.sin(a)) > 0.3) continue;
            m.slab("strap", [P(r - 0.1, 0.075, -0.018), P(r + 0.06, 0.07, -0.03), P(r + 0.06, 0.07, 0.03), P(r - 0.1, 0.075, 0.018)], [-0.06, 0, 0]);
      m.rod("steel", P(r + 0.0, 0.07, -0.03), P(r + 0.12, 0.12, 0.045), 0.017, 3, false);
    }
  });
  m.scope("front marks", () => csdNumberPlate(t, { end: 1, x: doorX(DOOR, 0.1) - 0.02 }, y - 0.06, CSD636_NUMBER, { w: 0.6, h: 0.2 }));
  m.scope("smokebox saddle", () => {
    // the riveted wings under the ring, out to the ends of the boards and the stays down to the platform
    for (const s of [-1, 1]) {
      m.slab("smokebox", ([[0.18, 2.12], [0.72, 2.12], [0.98, 2.2], [0.82, 2.64], [0.3, 2.4]] as Pt[]).map(([z, v]): Vec3 => [t.X(1.83), v, s * z]), [-0.025, 0, 0]);
      m.slab("smokebox", ([[0.8, 2.13], [1.36, 2.2], [1.38, 2.3], [0.95, 2.34], [0.78, 2.5]] as Pt[]).map(([z, v]): Vec3 => [t.X(1.8), v, s * z]), [-0.02, 0, 0]);
      m.rod("fitting", [t.X(1.86), PLATFORM, s * 1.0], [t.X(1.86), 2.14, s * 1.0], 0.022, 5, false);
    }
  });
}

function boiler(t: Steam): void {
  const m = t.m;
  m.scope("boiler", () => { for (let i = 0; i + 1 < BARREL.length; i++) hoop(t, "paint", BARREL[i]!.x, circle(BARREL[i]!.y, BARREL[i]!.r), BARREL[i + 1]!.x, circle(BARREL[i + 1]!.y, BARREL[i + 1]!.r)); });
  m.scope("boiler bands", () => {
    for (const x of [4.52, 5.06, 8.33]) {
      const b = barrelAt(x + 0.001);
      hoop(t, "band", x - 0.022, circle(b.y, b.r + 0.009), x + 0.022, circle(barrelAt(x + 0.022).y, barrelAt(x + 0.022).r + 0.009));
    }
  });
  m.scope("firebox", () => {
    // its flanks run straight down past the board to the ashpan
    const ring = (o: Pt[]): Ring => o.map(([x, y]): [number, number] => [t.X(x), y]);
    const hi = ring([[10.0, 3.1], [10.2, 2.2], [12.1, 2.2], [12.1, 3.1]]);
    const lo = ring([[10.3, 2.2], [10.55, 1.74], [12.1, 1.74], [12.1, 2.2]]);
    m.sweep("paint", "z", hi, -1.09, hi, 1.09);
    m.sweep("black", "z", lo, -1.0, lo, 1.0);
    for (const s of [-1, 1]) {
      panel(t, "smokebox", s, [[10.28, 2.42], [11.5, 2.42], [11.5, 3.0], [10.2, 3.0]], 1.112, 0.03);
      // the wash-out plugs along the crown
      for (const x of [10.6, 10.95, 11.45, 11.8]) {
        const b = barrelAt(x);
        const a = (52 * Math.PI) / 180;
        m.rod("fitting", [t.X(x), b.y + (b.r - 0.02) * Math.sin(a), s * (b.r - 0.02) * Math.cos(a)], [t.X(x), b.y + (b.r + 0.03) * Math.sin(a), s * (b.r + 0.03) * Math.cos(a)], 0.045, 6);
      }
    }
  });
  m.scope("chimney", () => {
    m.emit("smoke", [t.X(2.754), 4.65, 0], 0.28);
    turned(t, "smokebox", 2.754, 0, [[0.44, 3.93], [0.35, 4.09], [0.3, 4.2], [0.31, 4.57], [0.335, 4.575], [0.335, 4.645]], 15);
    sheet(t, "inside", ([u, v]) => [t.X(2.754) + u, 4.649, v], ngon(14, 0.285, 0, 0, 0) as Pt[], [0, 1, 0]);
  });
  m.scope("domes", () => {
    const ridge = (x: number, r: number, y: number) => {
      const c = (k: number): Ring => ngon(15, k, Math.PI / 15, t.X(x), 0);
      m.loft("band", c(r), y - 0.02, c(r + 0.016), y, false);
      m.loft("band", c(r + 0.016), y, c(r), y + 0.02, false);
    };
    // sand first, with its lid, then the lower, broader steam dome, a hoop round each shoulder
    m.scope("sand dome", () => {
      turned(t, "paint", 3.78, 0, [[0.5, 3.9], [0.46, 4.1], [0.46, 4.48], [0.4, 4.57], [0.25, 4.6]], 15);
      ridge(3.78, 0.458, 4.46);
      turned(t, "strap", 3.78, 0, [[0.26, 4.58], [0.24, 4.65]], 12);
    });
    m.scope("steam dome", () => {
      turned(t, "paint", 5.355, 0, [[0.57, 3.88], [0.525, 4.08], [0.525, 4.49], [0.46, 4.59], [0.2, 4.65]], 15);
      ridge(5.355, 0.522, 4.47);
      // the maker's plate on its right
      m.slab("plateFrame", ([[5.5, 4.2], [5.76, 4.2], [5.76, 4.37], [5.5, 4.37]] as Pt[]).map(([x, y]): Vec3 => [t.X(x), y, Math.sqrt(0.54 ** 2 - (x - 5.355) ** 2)]), [0, 0, -0.05]);
    });
  });
  m.scope("safety valves", () => {
    // an elbow off the steam dome on each side, a capped valve on it
    for (const s of [-1, 1]) {
      pipe(t, "strap", [[5.75, 4.22, s * 0.27], [6.08, 4.2, s * 0.27], [6.18, 4.41, s * 0.27]], 0.09, 6);
      turned(t, "fitting", 6.18, s * 0.27, [[0.07, 4.36], [0.1, 4.43], [0.085, 4.56], [0.04, 4.64]], 7);
    }
  });
  m.scope("feed water purifier", () => {
    // two drums lying side by side on a saddle, their fronts under one hood that reaches the boiler
    const [z, y, r] = [0.335, 4.33, 0.32];
    const hood = (k: number): Ring => mirrored([[0.62 * k, 3.8], [0.67 * k, 4.12], [0.675 * k, 4.4], [0.6 * k, 4.57], [0.45 * k, 4.645], [0.2, 4.655]]);
    for (const s of [-1, 1]) {
      lying(t, "paint", s * z, y, [[r, 6.6], [r, 7.7], [r * 0.8, 7.78]], 13);
      m.slab("paint", [[t.X(6.6), 3.86, s * 0.5], [t.X(7.6), 3.86, s * 0.5], [t.X(7.6), 4.16, s * 0.5], [t.X(6.6), 4.16, s * 0.5]], [0, 0, -s * 0.03]);
    }
    t.box("paint", 7.55, 7.58, 3.86, 4.16, -0.47, 0.47);
    // the valley between the drums
    t.box("paint", 6.7, 7.62, 4.1, 4.5, -0.2, 0.2);
    hoop(t, "smokebox", 6.38, hood(0.95), 6.46, hood(1));
    hoop(t, "smokebox", 6.46, hood(1), 6.8, hood(1));
    sheet(t, "smokebox", onEnd(t, 1, 6.38), hood(0.95) as Pt[], [1, 0, 0]);
    sheet(t, "smokebox", onEnd(t, -1, 6.8), hood(1) as Pt[], [-1, 0, 0]);
  });
  m.scope("whistle stand", () => {
    // behind the drums: the tall stands of the regulator and whistle rods, joined by a bar
    for (const s of [-1, 1]) {
      for (const x of [8.35, 9.05]) m.rod("fitting", [t.X(x), 3.75, s * 0.42], [t.X(x), 4.22, s * 0.42], 0.035, 4, false);
      m.rod("fitting", [t.X(8.2), 4.22, s * 0.41], [t.X(9.15), 4.25, s * 0.41], 0.022, 5);
    }
    turned(t, "fitting", 8.7, 0, [[0.12, 4.0], [0.05, 4.1], [0.09, 4.22], [0.05, 4.4]], 6);
  });
}

function pipes(t: Steam): void {
  const m = t.m;
  const z = (x: number, y: number, off = 0.05) => skin(x, y) + off;
  const run = (mt: string, s: number, pts: readonly Pt[], r: number, n = 4, off = 0.05) => pipe(t, mt, pts.map(([x, y]) => [x, y, s * z(x, y, off)] as const), r, n);
  m.scope("exhaust pipes", () => {
    // the thick lagged pipe along the boiler's foot, from the high-pressure cylinder to the rounded box on the smokebox
    for (const s of [-1, 1]) {
      lying(t, "lag", s * 0.99, 2.47, [[0.125, 3.5], [0.125, 8.45]], 9);
      pipe(t, "lag", [[8.4, 2.47, s * 0.99], [8.66, 2.43, s * 1.0], [8.81, 2.26, s * 1.05], [8.82, 1.55, s * 1.08]], 0.12, 6);
      for (const x of [7.0]) hoop(t, "band", x - 0.03, ngon(10, 0.137, 0, s * 0.99, 2.47), x + 0.03, ngon(10, 0.137, 0, s * 0.99, 2.47));
      const box = (k: number, a: number): Ring => ([[0.72, 2.36 + a], [1.12, 2.34 + a], [1.18, 2.4 + a], [1.13, 2.58 + a], [1.0, 2.68 + a], [0.72, 2.72 + a]] as Pt[]).map(([u, v]): [number, number] => [s * (0.72 + (u - 0.72) * k), 2.5 + (v - 2.5) * k]);
      hoop(t, "black", 2.95, box(0.8, 0.06), 3.05, box(1, 0.05));
      hoop(t, "black", 3.05, box(1, 0.05), 3.56, box(0.97, 0));
      sheet(t, "black", onEnd(t, 1, 2.95), box(0.8, 0.06) as Pt[], [1, 0, 0]);
      sheet(t, "black", onEnd(t, -1, 3.56), box(0.97, 0) as Pt[], [-1, 0, 0]);
    }
  });
  m.scope("boiler pipes", () => {
    // right: the feed's stop valve and its bent runs back to the cab
    const s = 1;
    m.rod("fitting", [t.X(6.25), 3.42, z(6.2, 3.42, -0.02)], [t.X(6.25), 3.42, z(6.2, 3.42, 0.13)], 0.06, 7);
    m.rod("fitting", [t.X(6.0), 3.44, z(6.2, 3.42, 0.08)], [t.X(6.55), 3.4, z(6.2, 3.42, 0.08)], 0.035, 6);
    run("fitting", s, [[6.5, 3.4], [6.8, 3.24], [8.3, 3.2], [10.33, 3.2], [12.1, 3.2]], 0.032, 4);
    run("fitting", s, [[6.45, 4.02], [6.62, 3.86], [6.72, 3.6], [7.0, 3.32], [7.1, 3.0], [7.3, 2.72]], 0.026, 4);
    run("fitting", s, [[8.1, 3.9], [8.12, 3.2], [8.2, 2.62]], 0.03, 4);
    // the thick pipe round the firebox's corner, down through the board
    pipe(t, "fitting", [[10.0, 3.02, z(10.2, 3.0, 0.05)], [11.6, 3.06, 1.17], [11.72, 3.0, 1.17], [11.74, 2.3, 1.17]], 0.034, 5);
    // left: the lagged feed pipes, one over another
    run("lag", -1, [[4.4, 3.76], [5.6, 3.68], [8.9, 3.56], [12.1, 3.5]], 0.034, 4);
    run("lag", -1, [[2.9, 3.42], [6.9, 3.42], [7.6, 3.34], [11.7, 3.2], [11.95, 2.95], [11.95, 2.3]], 0.03, 4);
    run("lag", -1, [[6.9, 3.95], [7.0, 3.42], [7.05, 3.1], [7.3, 2.8]], 0.03, 4);
    // both: the sand pipes, down round the smokebox
    for (const e of [-1, 1]) {
      pipe(t, "black", [[3.6, 4.2, e * 0.44], [3.3, 3.96, e * 0.5], [3.1, 3.7, e * z(3.1, 3.7, 0.035)], [2.98, 3.12, e * 0.98], [3.02, 2.72, e * 0.88], [3.3, 2.3, e * 0.72]], 0.028, 3);
    }
  });
  m.scope("handrails", () => {
    const rail = (s: number, x0: number, x1: number, y: number, posts: readonly number[]) => {
      m.rod("fitting", [t.X(x0), y, s * z(x0, y, 0.09)], [t.X(x1), y, s * z(x1, y, 0.09)], 0.02, 4);
      for (const x of posts) m.rod("fitting", [t.X(x), y, s * z(x, y, -0.03)], [t.X(x), y, s * z(x, y, 0.085)], 0.017, 3, false);
    };
    rail(1, 2.02, 3.0, 3.6, [2.06, 2.96]);
    rail(1, 6.3, 8.25, 3.5, [6.36, 8.12]);
    rail(1, 8.25, 10.33, 3.5, [10.3]);
    rail(1, 10.33, 12.08, 3.5, []);
    rail(-1, 2.6, 4.5, 3.64, [2.64, 4.4]);
    rail(-1, 1.95, 4.5, 2.95, [2.0, 4.4]);
    rail(-1, 4.6, 8.25, 3.72, [6.2, 8.1]);
    rail(-1, 8.25, 10.33, 3.72, [10.3]);
    rail(-1, 10.33, 12.08, 3.72, []);
  });
  m.scope("dome footplank", () => {
    // right: the plank beside the domes on its brackets; left a single step
    m.slab("black", [[t.X(2.85), 3.62, 0.76], [t.X(5.66), 3.62, 0.76], [t.X(5.66), 3.62, 1.03], [t.X(3.05), 3.62, 1.03]], [0, -0.03, 0]);
    for (const x of [3.3, 5.3]) m.slab("black", [[t.X(x), 3.59, 0.78], [t.X(x), 3.59, 1.0], [t.X(x), 3.45, 0.85]], [-0.02, 0, 0]);
    t.sideBox("black", -1, 2.55, 3.05, 3.56, 3.59, 0.8, 1.04);
    // the footsteps on the flank
    for (const [x, s] of [[2.45, 1], [5.6, 1]] as const) {
      t.sideBox("black", s, x - 0.13, x + 0.13, 3.02, 3.045, 0.9, 1.1);
      m.slab("black", [[t.X(x), 3.02, s * 0.9], [t.X(x), 3.02, s * 1.07], [t.X(x), 2.9, s * 0.88]], [-0.02, 0, 0]);
    }
  });
}

// --- the front ----------------------------------------------------------------------------------

/** A round buffer at end e, from the beam's face to its head: a tapered sleeve with a bright rim, the slightly crowned plate. */
export function buffer(t: Steam, e: number, s: number, face: number, head: number): void {
  const c = (k: number, n = 12): Ring => ngon(n, k, 0, s * 0.875, 1.05);
  const at = (d: number) => head + e * d;
  hoop(t, "strap", face - e * 0.02, c(0.125), at(0.17), c(0.105));
  hoop(t, "steel", at(0.19), c(0.116), at(0.15), c(0.116));
  sheet(t, "steel", onEnd(t, e, at(0.15)), c(0.116) as Pt[], [e, 0, 0]);
  hoop(t, "steel", at(0.16), c(0.05, 6), at(0.05), c(0.05, 6));
  hoop(t, "headMetal", at(0.04), c(0.185), at(0.025), c(0.185));
  hoop(t, "headMetal", at(0.025), c(0.185), head, c(0.15));
  sheet(t, "headMetal", onEnd(t, -e, at(0.04)), c(0.185) as Pt[], [-e, 0, 0]);
  sheet(t, "headMetal", onEnd(t, e, head), c(0.15) as Pt[], [e, 0, 0]);
}

/** The oil lamp of the photographs: a drum with a bright ring and a chimney, on a splayed stand. */
function lampStand(t: Steam, s: number): void {
  const m = t.m;
  const [x, y, z, r] = [0.6, 1.58, s * 0.88, 0.14];
  m.scope("lamp", () => {
    lying(t, "black", z, y, [[r, x + 0.03], [r, x + 0.2]], 12);
    t.box("black", x + 0.1, x + 0.33, y - 0.13, y + 0.2, z - 0.115, z + 0.115);
    hoop(t, "chrome", x, ngon(12, r, 0, z, y), x + 0.05, ngon(12, r * 1.06, 0, z, y));
    line(t, "chrome", onEnd(t, 1, x), [1, 0, 0], ngon(12, r * 0.92, 0, z, y) as Pt[], r * 0.18, { closed: true });
    sheet(t, "lampHead", onEnd(t, 1, x, -0.004), ngon(12, r * 0.86, 0, z, y) as Pt[], [1, 0, 0]);
    turned(t, "black", x + 0.21, z, [[0.075, y + 0.19], [0.055, y + 0.25], [0.055, y + 0.42], [0.06, y + 0.46]], 7);
    m.loft("black", ngon(4, 0.2, Math.PI / 4, t.X(x + 0.2), z), PLATFORM, ngon(4, 0.12, Math.PI / 4, t.X(x + 0.2), z), y - 0.12, false);
  });
}

function front(t: Steam): void {
  const m = t.m;
  m.scope("buffer beam", () => {
    t.box("black", BEAM, BEAM + 0.1, 0.84, PLATFORM - 0.02, -1.2, 1.2);
    for (const s of [-1, 1]) {
      t.sideBox("black", s, BEAM + 0.1, BEAM + 0.36, 0.86, PLATFORM - 0.02, 0.62, 1.18);
      // round buffers in bright sleeves
      t.sideBox("black", s, BEAM - 0.03, BEAM + 0.01, 0.88, 1.17, 0.7, 1.05);
      buffer(t, 1, s, BEAM, 0);
    }
    rivets(m, "strap", onEnd(t, 1, BEAM, 0.001), [-0.5, 0.5].flatMap((z): Pt[] => [[z, 0.92], [z, 1.1]]), [1, 0, 0], 0.02, 0.016);
    couplingAndHose(t, 1, BEAM);
  });
  m.scope("front platform", () => {
    m.slab("grey", ([[BEAM - 0.02, -1.18], [2.0, -0.95], [2.0, 0.95], [BEAM - 0.02, 1.18]] as Pt[]).map(([x, z]): Vec3 => [t.X(x), PLATFORM, z]), [0, -0.022, 0]);
    for (const s of [-1, 1]) {
      // the plate frame ahead of the cylinders with its rivets, the guard iron to the rail
      panel(t, "black", s, [[BEAM + 0.36, 0.72], [2.2, 0.72], [2.2, PLATFORM - 0.022], [BEAM + 0.1, PLATFORM - 0.022], [BEAM + 0.1, 0.84]], 0.63, 0.04);
      rivets(m, "strap", onSide(t, s, 0.631), [1.12, 2.1].flatMap((x): Pt[] => [[x, 1.0], [x, 1.12]]), [0, 0, s], 0.018, 0.014);
      m.slab("black", [[t.X(1.0), 0.86, s * 0.72], [t.X(1.14), 0.86, s * 0.72], [t.X(1.06), 0.1, s * 0.75], [t.X(0.98), 0.1, s * 0.75]], [0, 0, s * 0.03]);
      // the leaf spring of the leading axle over the deck, in its buckle
      for (const [h, y] of [[0.42, 1.43], [0.26, 1.385]] as const) t.sideBox("fitting", s, LEAD - h, LEAD + h, y - 0.022, y + 0.022, 0.52, 0.62);
      t.sideBox("strap", s, LEAD - 0.035, LEAD + 0.035, PLATFORM, 1.48, 0.51, 0.63);
      for (const e of [-1, 1]) m.rod("strap", [t.X(LEAD + e * 0.4), PLATFORM, s * 0.57], [t.X(LEAD + e * 0.4), 1.52, s * 0.57], 0.022, 4);
      // the marker rod
      m.rod("steel", [t.X(0.72), PLATFORM - 0.01, s * 0.64], [t.X(0.72), 1.99, s * 0.64], 0.013, 4);
      turned(t, "steel", 0.72, s * 0.64, [[0.024, 1.97], [0.012, 2.01]], 4);
      // the step hung from the beam
      for (const z of [0.93, 1.15]) m.rod("black", [t.X(0.87), 0.41, s * z], [t.X(0.87), 0.86, s * z], 0.018, 4, false);
      t.sideBox("grey", s, 0.74, 0.98, 0.4, 0.425, 0.9, 1.19);
    }
    // the brake standpipe with its hose bent over the beam
    m.rod("fitting", [t.X(0.72), PLATFORM - 0.01, 0.2], [t.X(0.72), 1.58, 0.2], 0.026, 5);
    pipe(t, "fitting", [[0.72, 1.56, 0.2], [0.7, 1.63, 0.16], [0.68, 1.64, 0.06]], 0.032, 5);
    pipe(t, "black", [[0.68, 1.64, 0.06], [0.56, 1.56, 0.0], [0.48, 1.15, -0.12], [0.5, 1.0, -0.14]], 0.04, 5);
    // the frame's cross plate, and the leading axle's guides under it
    t.box("frame", 0.76, 2.2, 0.8, 1.16, -0.5, 0.5);
  });
  for (const s of [-1, 1]) lampStand(t, s);
}

// --- under the boiler ---------------------------------------------------------------------------

function board(t: Steam): void {
  const m = t.m;
  m.scope("running board", () => {
    for (const s of [-1, 1]) {
      t.sideBox("black", s, BOARD.x0, BOARD.x1, BOARD.y - 0.03, BOARD.y, 0.7, BOARD.half);
      t.sideBox("strap", s, BOARD.x0, BOARD.x1, BOARD.y - 0.1, BOARD.y - 0.031, BOARD.half - 0.03, BOARD.half - 0.005);
      for (const x of [2.6, 5.6]) m.slab("black", [[t.X(x), 2.27, s * 0.6], [t.X(x), 2.27, s * 1.33], [t.X(x), 2.19, s * 1.33], [t.X(x), 2.0, s * 0.6]], [-0.03, 0, 0]);
      // the oil presses on the board's edge, a comb of pipes under each
      for (const x of [4.33, 10.3]) {
        t.sideBox("fitting", s, x - 0.2, x + 0.2, 1.88, 2.24, 1.06, 1.36);
        t.sideBox("strap", s, x - 0.23, x + 0.23, 2.3, 2.335, 1.0, 1.4);
        for (let i = 0; i < 3; i++) m.rod("steel", [t.X(x - 0.14 + i * 0.13), 1.89, s * 1.32], [t.X(x - 0.24 + i * 0.2), 1.66, s * 1.16], 0.01, 3, false);
        m.rod("fitting", [t.X(x + 0.26), 2.1, s * 1.1], [t.X(x + 0.26), 2.1, s * 1.34], 0.08, 6);
      }
    }
    // right: the reversing screw's long housing over the board
    lying(t, "strap", 1.24, 2.42, [[0.07, 9.0], [0.07, 9.3], [0.045, 9.32], [0.045, 12.1]], 6);
    m.rod("fitting", [t.X(10.4), 2.1, 1.36], [t.X(12.2), 2.12, 1.36], 0.022, 5);
  });
  m.scope("frame", () => {
    // what carries the boiler over the second engine; open daylight under the smokebox
    t.box("frame", 5.2, 10.4, 1.5, 2.19, -0.42, 0.42);
    t.box("frame", 9.6, 14.2, 1.45, 1.59, -0.55, 0.55);
    t.box("frame", 13.9, 15.0, 0.95, 1.25, -0.4, 0.4);
    t.box("black", 4.85, 5.0, 1.55, 2.25, -0.5, 0.5);
    for (const s of [-1, 1]) t.sideBox("frame", s, 6.0, 7.9, 2.0, 2.27, 0.42, 0.72);
  });
  m.scope("air reservoirs", () => {
    // right: a small riveted one under the board's edge, a big one behind it
    lying(t, "paint", 1.2, 2.03, [[0.08, 6.93], [0.155, 6.98], [0.155, 8.07], [0.1, 8.11]], 10);
    lying(t, "paint", 0.94, 1.74, [[0.24, 6.17], [0.27, 6.22], [0.27, 7.86], [0.2, 7.92]], 12);
    for (const x of [7.2]) hoop(t, "band", x - 0.03, ngon(12, 0.283, Math.PI / 12, 0.94, 1.74), x + 0.03, ngon(12, 0.283, Math.PI / 12, 0.94, 1.74));
    pipe(t, "steel", [[6.93, 2.03, 1.2], [6.8, 2.02, 1.2], [6.2, 1.98, 1.18], [5.6, 2.02, 1.1]], 0.014, 4);
  });
  m.scope("compressor", () => {
    // left, through the board: the steam cylinder over the ribbed air cylinders
    const at = (y0: number, y1: number, r: number, mt: string) => m.rod(mt, [t.X(7.15), y0, -1.2], [t.X(7.15), y1, -1.2], r, 7);
    at(1.62, 2.24, 0.15, "fitting");
    for (let i = 0; i < 3; i++) at(1.68 + i * 0.19, 1.78 + i * 0.19, 0.185, "strap");
    at(2.24, 2.51, 0.1, "fitting");
    at(2.5, 3.2, 0.165, "fitting");
    at(3.12, 3.18, 0.19, "strap");
    at(3.21, 3.32, 0.09, "fitting");
  });
}

// --- the cab ------------------------------------------------------------------------------------

const CAB = { x0: 12.1, x1: 14.32, foot: 1.62, half: 1.45, sill: 2.71, eave: 3.56 };
/** The roof's right half, from the eave to the crown. */
const ROOF: Pt[] = [[1.47, 3.52], [1.4, 3.66], [1.2, 3.87], [0.9, 4.07], [0.5, 4.23], [0, 4.3]];

function cab(t: Steam): void {
  const m = t.m;
  const T = 0.03;
  m.scope("cab", () => {
    m.scope("sheets", () => {
      const wall = mirrored([[CAB.half - 0.002, CAB.foot], [CAB.half - 0.002, 3.54], [1.38, 3.65], [1.18, 3.86], [0.89, 4.05], [0.5, 4.21]]);
      t.section("paint", CAB.x0, CAB.x0 + 0.03, wall);
      t.section("inside", CAB.x0 + 0.032, CAB.x0 + 0.05, wall.map(([z, y]): Pt => [z * 0.97, y]));
      for (const s of [-1, 1]) {
        panel(t, "paint", s, [[CAB.x0 + 0.03, CAB.foot], [CAB.x1, CAB.foot], [CAB.x1, CAB.sill], [CAB.x0 + 0.03, CAB.sill]], CAB.half, T);
        panel(t, "paint", s, [[CAB.x0 + 0.03, CAB.sill], [13.18, CAB.sill], [13.18, CAB.eave], [CAB.x0 + 0.03, CAB.eave]], CAB.half, T);
        panel(t, "paint", s, [[13.18, 3.4], [13.32, 3.47], [15.1, 3.47], [15.1, CAB.eave], [13.18, CAB.eave]], CAB.half, T);
        // the beading along the sill and foot
        t.sideBox("strap", s, CAB.x0, 13.16, CAB.sill - 0.012, CAB.sill + 0.012, CAB.half, CAB.half + 0.012);
        t.sideBox("steel", s, 13.16, CAB.x1, CAB.sill - 0.01, CAB.sill + 0.02, CAB.half - 0.04, CAB.half + 0.02);
        t.sideBox("strap", s, CAB.x0 - 0.02, CAB.x1 + 0.02, CAB.foot - 0.045, CAB.foot, CAB.half - 0.08, CAB.half + 0.02);
        // the bright posts: one swept forward to the eave behind the opening, one in front of it
        pipe(t, "steel", [[14.2, CAB.sill, s * 1.43], [14.2, 3.25, s * 1.43], [14.02, 3.49, s * 1.43]], 0.022, 4);
        pipe(t, "steel", [[13.28, 2.78, s * 1.47], [13.28, 3.2, s * 1.47], [13.17, 3.3, s * 1.44]], 0.018, 4);
        m.rod("steel", [t.X(12.42), 2.8, s * 1.49], [t.X(12.42), 3.26, s * 1.49], 0.014, 4);
        // the armrest on the sill
        t.sideBox("fitting", s, 13.4, 13.95, CAB.sill + 0.02, CAB.sill + 0.09, 1.3, 1.5);
      }
      t.box("black", CAB.x0 + 0.05, 15.12, 1.6, 1.66, -1.36, 1.36);
    });
    m.scope("roof", () => {
      for (const s of [-1, 1]) for (let i = 0; i + 1 < ROOF.length; i++) {
        const [a, b] = [ROOF[i]!, ROOF[i + 1]!];
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const n: Pt = [(b[1] - a[1]) / l, (a[0] - b[0]) / l];
        const [x0, x1] = [t.X(CAB.x0 - 0.05), t.X(CSD636_JOINT - 0.005)];
        m.slab("roof", [[x0, a[1], s * a[0]], [x1, a[1], s * a[0]], [x1, b[1], s * b[0]], [x0, b[1], s * b[0]]], [0, -n[1] * 0.03, -s * n[0] * 0.03]);
      }
      // the hinged ventilator over the middle, open to the rear
      const v = (x0: number, x1: number): Ring => [[t.X(x0), 4.24], [t.X(x1), 4.24], [t.X(x1), 4.56], [t.X(x0), 4.33]];
      m.sweep("roof", "z", v(13.3, 13.95), -0.55, v(13.3, 13.95), 0.55);
      t.box("inside", 13.952, 13.965, 4.3, 4.52, -0.5, 0.5);
    });
    m.scope("backhead", () => {
      t.section("black", CAB.x0 + 0.05, 12.62, mirrored([[0.92, 1.66], [1.0, 2.9], [0.88, 3.5], [0.55, 3.82]]));
      for (const z of [-0.42, 0.42]) {
        lying(t, "brass", z, 3.42, [[0.1, 12.6], [0.1, 12.66]], 8);
        sheet(t, "white", onEnd(t, -1, 12.66, 0.002), ngon(10, 0.08, 0, z, 3.42) as Pt[], [-1, 0, 0]);
      }
      t.box("steel", 12.7, 12.73, 3.14, 3.18, -0.35, 0.5);
      m.rod("steel", [t.X(12.62), 3.16, 0], [t.X(12.72), 3.16, 0], 0.03, 5);
      t.box("strap", 12.62, 12.66, 2.05, 2.5, -0.28, 0.28);
    });
    m.scope("windows", () => {
      for (const s of [-1, 1]) {
        const pane = (at: (off: number) => Place, o: readonly Pt[], n: Vec3) => {
          line(t, "strap", at(0.004), n, o, 0.045, { closed: true });
          sheet(t, "glass", at(0.006), o, n);
        };
        // the square light in the side, the arched one in the front beside the firebox
        const sq: Pt[] = [[12.58, 2.8], [12.98, 2.8], [12.98, 3.22], [12.58, 3.22]];
        pane((off) => onSide(t, s, CAB.half + off), sq, [0, 0, s]);
        sheet(t, "glass", onSide(t, s, CAB.half - T - 0.004), sq, [0, 0, -s]);
        const arch: Pt[] = [[1.17, 2.72], [1.4, 2.72], [1.4, 3.22], [1.35, 3.33], [1.22, 3.33], [1.17, 3.22]].map(([z, y]): Pt => [s * z!, y!]);
        pane((off) => onEnd(t, 1, CAB.x0, off), arch, [1, 0, 0]);
        sheet(t, "glass", onEnd(t, -1, CAB.x0 + 0.05, 0.004), arch, [-1, 0, 0]);
      }
    });
  });
  m.scope("under the cab", () => {
    for (const s of [-1, 1]) {
      // the injector with its bent pipes
      lying(t, "fitting", s * 1.2, 1.2, [[0.1, 12.75], [0.1, 13.05], [0.06, 13.07], [0.06, 13.5]], 5);
      pipe(t, "fitting", [[12.76, 1.2, s * 1.2], [12.4, 1.28, s * 1.23], [11.88, 1.55, s * 1.23], [11.8, 2.2, s * 1.16]], 0.045, 5);
      pipe(t, "fitting", [[13.42, 1.24, s * 1.2], [13.5, 1.4, s * 1.2], [13.5, 1.62, s * 1.2]], 0.03, 4);
      // the crew's ladders: the cab's, and beside it the tender's with the narrow door plate over it
      for (const [a, z] of [[14.36, 1.38], [14.8, 1.36]] as const) {
        for (const x of [a, a + 0.36]) m.rod("black", [t.X(x + 0.015), 0.42, s * (z - 0.02)], [t.X(x + 0.015), 1.6, s * (z - 0.02)], 0.022, 4, false);
        for (const y of a < 14.5 ? [0.42, 0.8, 1.18] : [0.42, 0.98]) t.sideBox("grey", s, a - 0.02, a + 0.41, y, y + 0.03, z - 0.2, z + 0.02);
      }
      panel(t, "paint", s, [[14.92, 1.66], [15.18, 1.66], [15.18, 2.6], [14.92, 2.6]], 1.34, 0.03);
      m.rod("steel", [t.X(14.86), 1.66, s * 1.36], [t.X(14.86), 2.56, s * 1.36], 0.02, 4, false);
    }
  });
}

// --- the two engines ----------------------------------------------------------------------------

/** The kit's cylinders reach to their glands, so that the crossheads run where the drawing has them. */
const LP = { x0: 2.24, x1: 3.644, y: 0.71, r: 0.44 };
const HP = { x0: LP.x0 + PITCH, x1: LP.x1 + PITCH, y: 0.68, r: 0.3 };

/** What differs between them, in the first engine's lengths: casing, its (out, up) ring, cover and chest. */
const ENGINE = {
  lp: { a: 2.3, b: 3.22, y: LP.y, ring: [[0.55, 0.26], [1.2, 0.26], [1.4, 0.34], [1.5, 0.52], [1.515, 0.7], [1.515, 1.45], [1.46, 1.64], [1.32, 1.76], [1.15, 1.8], [0.55, 1.8]] as Pt[], cover: { z: 1.0, r: 0.475 }, chest: { y: 1.46, z: 1.19, r: 0.31 } },
  hp: { a: 2.33, b: 3.26, y: HP.y, ring: [[0.55, 0.36], [1.12, 0.36], [1.3, 0.44], [1.4, 0.64], [1.5, 1.08], [1.505, 1.3], [1.44, 1.47], [1.3, 1.56], [1.15, 1.58], [0.55, 1.58]] as Pt[], cover: { z: 1.08, r: 0.34 }, chest: { y: 1.28, z: 1.2, r: 0.27 } },
};

function dressing(m: MeshBuilder, s: number, c: { x0: number; x1: number; y: number; z: number; r: number }): void {
  const low = c.r > 0.4;
  const e = low ? ENGINE.lp : ENGINE.hp;
  // x in the first engine's lengths, for both
  const X = (x: number) => c.x1 + LP.x0 - x;
  const shim = { m, X } as unknown as Steam;
  const casing: Ring = e.ring.map(([z, y]): [number, number] => [s * z, y]);
  const small: Ring = e.ring.map(([z, y]): [number, number] => [s * (0.55 + (z - 0.55) * 0.965), e.y + (y - e.y) * 0.965]);
  const at = (x: number, y: number, z: number): Vec3 => [X(x), y, s * z];
  const plate = (mt: string, o: readonly Pt[], z: number, d: number) => m.slab(mt, o.map(([x, y]) => at(x, y, z)), [0, 0, -s * d]);
  const drum = (mt: string, y: number, z: number, rows: readonly Pt[], n: number) => {
    for (let i = 0; i + 1 < rows.length; i++) m.sweep(mt, "x", ngon(n, rows[i]![0], Math.PI / n, s * z, y), X(rows[i]![1]), ngon(n, rows[i + 1]![0], Math.PI / n, s * z, y), X(rows[i + 1]![1]), i + 2 === rows.length);
  };
  m.sweep("paint", "x", casing, X(e.b), casing, X(e.a + 0.03), false);
  sheet(shim, "paint", onEnd(shim, -1, e.b), casing as Pt[], [-1, 0, 0]);
  m.sweep("paint", "x", casing, X(e.a + 0.03), small, X(e.a), false);
  sheet(shim, "paint", onEnd(shim, 1, e.a), small as Pt[], [1, 0, 0]);
  // the covers with their bolts, bright round the rim, behind them the rear ones
  const cover = (y: number, z: number, r: number, bolts: number, out: number) => {
    faced(shim, "steel", s * z, y, [[r, e.a + 0.02], [r, e.a - 0.03]], 16, false);
    sheet(shim, "black", onEnd(shim, 1, e.a - 0.034), ngon(16, r * 0.95, Math.PI / 16, s * z, y) as Pt[], [1, 0, 0]);
    faced(shim, "smokebox", s * z, y, [[r * 0.78, e.a - 0.034], [r * 0.72, e.a - out]], 10);
    rivets(m, "steel", ([u, v]) => [X(e.a - 0.035), v, u], Array.from({ length: bolts }, (_, i): Pt => { const a = ((i + 0.5) / bolts) * Math.PI * 2; return [s * z + r * 0.88 * Math.cos(a), y + r * 0.88 * Math.sin(a)]; }), [1, 0, 0], 0.028, 0.03);
    const back = ngon(9, r * 0.93, 0, s * z, y);
    if (y < 1) return;
    hoop(shim, "black", e.b - 0.02, back, e.b + 0.07, back);
    sheet(shim, "black", onEnd(shim, -1, e.b + 0.07), back as Pt[], [-1, 0, 0]);
  };
  cover(e.y, e.cover.z, e.cover.r, low ? 12 : 8, 0.07);
  cover(e.chest.y, e.chest.z, e.chest.r, low ? 9 : 8, low ? 0.06 : 0.1);
  faced(shim, "steel", s * e.chest.z, e.chest.y, [[0.055, e.a - 0.04], [0.05, e.a - 0.17]], 6);
  drum("steel", e.y, 1.05, [[0.11, e.b + 0.05], [0.09, LP.x1]], 6);
  // the piston rod: in front the low-pressure one's bright tail tube over the leading wheel
  faced(shim, "steel", s * 1.05, e.y, low ? [[0.105, 2.26], [0.066, 2.16], [0.064, 1.5]] : [[0.09, 2.3], [0.075, 2.18]], 7);
  // the round peep holes in the casing
  for (const [y, r] of (low ? [[1.45, 0.075], [1.0, 0.055]] : [[1.26, 0.085]]) as Pt[]) {
    const z = low ? 1.516 : 1.505;
    const o = ngon(7, r, 0, 2.78, y) as Pt[];
    line(shim, "strap", ([x, v]) => at(x, v, z + 0.002), [0, 0, s], o, 0.022, { closed: true });
    sheet(shim, "inside", ([x, v]) => at(x, v, z + 0.001), o, [0, 0, s]);
  }

  // the girder from the casing to the motion plate, a flange above and below its web
  const gy = low ? 1.17 : 1.1;
  plate("black", [[e.b, gy - 0.05], [5.2, gy - 0.05], [5.2, gy + 0.05], [e.b, gy + 0.05]], 1.27, 0.02);
  for (const dy of [-0.062, 0.05]) m.slab("rod", [at(e.b, gy + dy, 1.24), at(5.2, gy + dy, 1.24), at(5.2, gy + dy, 1.31), at(e.b, gy + dy, 1.31)], [0, 0.012, 0]);
  // the motion plate: over the girder to the link, waisted beside the rods, hooked forward to the slide bar's end
  for (const o of [
    [[4.95, 1.02], [5.27, 1.02], [5.27, 1.34], [5.18, 1.66], [5.02, 1.66], [4.95, 1.34]],
    [[4.93, 0.5], [5.12, 0.42], [5.1, 0.76], [5.27, 1.02], [4.95, 1.02]],
    [[4.7, 0.27], [4.95, 0.24], [5.12, 0.42], [4.93, 0.5]],
    [[4.44, 0.34], [4.7, 0.27], [4.93, 0.5], [4.6, 0.47]],
  ] as Pt[][]) plate("black", o, 1.295, 0.035);
  // the single slide bar under the piston rod, the stay from the motion plate to the frames
  m.slab("rod", [at(3.5, 0.51, 0.99), at(4.95, 0.51, 0.99), at(4.95, 0.51, 1.2), at(3.5, 0.51, 1.2)], [0, -0.055, 0]);
  m.slab("black", [at(5.3, 1.5, 0.5), at(5.3, 1.5, 1.28), at(5.3, 1.66, 1.28), at(5.3, 1.8, 0.5)], [-0.04, 0, 0]);
  // the light frame over the spindle, falling to the motion plate; the lifting shaft, its arm and the hanger to the link
  const top = low ? 1.68 : 1.5;
  for (const o of [[[e.b, top - 0.04], [4.35, top - 0.04], [4.35, top + 0.04], [e.b, top + 0.04]], [[4.35, top - 0.04], [5.16, 1.42], [5.16, 1.5], [4.35, top + 0.04]]] as Pt[][]) plate("strap", o, 1.27, 0.05);
  m.rod("fitting", at(4.88, 1.8, 0.55), at(4.88, 1.8, 1.325), 0.07, 6);
  plate("fitting", [[4.83, 1.86], [4.9, 1.74], [5.3, 1.92], [5.31, 1.98], [5.25, 2.0]], 1.33, 0.03);
  plate("rod", [[5.17, 1.5], [5.23, 1.5], [5.3, 1.95], [5.25, 1.96]], 1.36, 0.02);
  if (!low) return;
  if (s > 0) {
    // between the cylinders the receiver, over it the exhaust column with the bowl that slides under the smokebox
    m.sweep("smokebox", "x", mirrored([[0.58, 1.0], [0.58, 1.62], [0.5, 1.74]]), X(3.2), mirrored([[0.58, 1.0], [0.58, 1.62], [0.5, 1.74]]), X(2.32), true);
    turned(shim, "smokebox", 2.754, 0, [[0.34, 1.72], [0.34, 1.8], [0.21, 1.82], [0.21, 2.0], [0.38, 2.17]], 12);
    turned(shim, "fitting", 2.6, -0.42, [[0.12, 1.72], [0.12, 1.84], [0.05, 1.9]], 6);
    // the receiver pipe's ball joint reaching back between the frames
    m.rod("smokebox", at(3.18, 1.5, 0), at(4.9, 1.62, 0), 0.19, 7, false);
  }
}

/** The crosshead's slipper round the single bar below the piston rod. */
function crosshead(m: MeshBuilder, s: number, at: (k: number, off?: number, dz?: number) => Vec3): void {
  const plate = (mt: string, o: readonly Pt[], z: number, d: number) => m.slab(mt, o.map(([k, y]) => at(k, y, z)), [0, 0, -s * d]);
  plate("steel", [[-0.2, -0.2], [0.2, -0.2], [0.12, 0.1], [-0.12, 0.1]], 0.05, 0.03);
  plate("steel", [[-0.2, -0.3], [0.2, -0.3], [0.2, -0.18], [-0.2, -0.18]], 0.115, 0.03);
}

export const CSD636_PALETTE = csdPalette("#26282b", {
  smokebox: { color: "#222326", roughness: 0.6 },
  door: { color: "#2a2c30", roughness: 0.4 },
  band: { color: "#383b40", metallic: 0.2, roughness: 0.45 },
  roof: { color: "#34363a", roughness: 0.65 },
  lag: { color: "#46484c", roughness: 0.55 },
  // no photograph shows red on the class: wheels, beam and rods stay as they are seen, black and bare
  wheel: { color: "#2e3034", roughness: 0.55 },
  beam: { color: "#1f2023", roughness: 0.6 },
  rodRed: { color: "#3b3e43", roughness: 0.5 },
  tyre: { color: "#606366", metallic: 0.35, roughness: 0.45 },
  rod: { color: "#707275", metallic: 0.35, roughness: 0.4 },
  steel: { color: "#808386", metallic: 0.35, roughness: 0.4 },
});

export function csd636Engine(): LocoSpec {
  const engine = (k: number, name: string, cylinder: typeof LP, chest: number, phase: number) => ({
    coupled: [k, k + 1, k + 2], main: k + 2, cylinder, crank: 0.33, phase, valveGear: true,
    trunnion: { x: 5.12 + (k - 1) * (PITCH / 3), y: chest - 0.02, foot: 0.46 }, valve: { x: 3.86 + (k - 1) * (PITCH / 3), y: chest }, name,
  });
  return {
    title: "CSD 636",
    palette: CSD636_PALETTE,
    heads: [0, CSD636_JOINT],
    beams: { front: false, rear: false },
    frame: { x0: 2.2, x1: 14.45, top: 1.3 },
    gear: {
      wheels: [{ x: LEAD, d: 0.95, spokes: 10 }, ...COUPLED.map((x) => ({ x, d: 1.44, spokes: 11 }))],
      engines: [engine(1, "front", LP, ENGINE.lp.chest.y, -2.0), engine(4, "rear", HP, ENGINE.hp.chest.y, -0.5)],
      leanWheels: true, outerFacesOnly: true, ownCylinders: true, ownSlideBars: true, mainWeightSpan: 1.15,
      cylinderZ: 1.08, reference: 1, wheelMaterial: "wheel",
      cylinderDressing: dressing, crossheadParts: crosshead,
    },
    number: { text: CSD636_NUMBER },
    extras: (t) => {
      smokebox(t);
      boiler(t);
      pipes(t);
      front(t);
      board(t);
      cab(t);
      t.m.scope("numbers", () => { for (const s of [-1, 1]) csdNumberPlate(t, { side: s, x: 13.05, z: CAB.half }, 2.12, CSD636_NUMBER, { w: 0.62, h: 0.22 }); });
    },
  };
}

/** The distant engine: the same shapes as the kit's plain ones, which the LOD adapter draws in place of the extras. */
export function csd636EngineLod(): LocoSpec {
  return {
    ...csd636Engine(),
    beams: { rear: false, y0: 0.84, y1: 1.18, length: [BEAM, 0.3], half: 1.18 },
    boiler: { x0: DOOR.x, x1: CAB.x0, y: 3.15, r: 0.97, smokebox: BARREL[0]!.x - DOOR.x },
    chimney: { x: 2.754, top: 4.65, r: 0.31 },
    domes: [{ x: 5.7, top: 4.65, r: 0.46, len: 4.2 }],
    runningBoard: { profile: [[BOARD.x0, BOARD.y], [BOARD.x1, BOARD.y]], half: BOARD.half, valance: 0.1 },
    cab: { x0: CAB.x0, x1: 15.15, half: [[CAB.half, CAB.foot], [CAB.half, CAB.eave], [0.9, 4.05], [0, 4.29]], roofY: CAB.eave, windows: [{ x0: 13.2, x1: 14.3, y0: 2.74, y1: 3.45 }] },
  };
}
