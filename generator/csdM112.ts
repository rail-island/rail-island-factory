// The CSD M 112.0, a small baggage locomotive: kkStB 4.0, built by Floridsdorf in 1880 as the
// Austrian North Western Railway's class IXb (Elbel's system): boiler and side tanks in
// front, an open cab behind them and a boarded luggage van on the same two axles under one
// roof. Drawn as M 112.001 stood at Polna in 1938, on the steam kit's running gear
// (steamLoco.ts, steamGear.ts) with a body and a link motion of its own.
//
// Measured on the builder's side view of 403, later M 112.002 (assets/steam-m112/SOURCES.md): 190 px/m at
// the front buffer and 178 at the rear, set by the 8,442 mm over the buffers and proved by the
// 3,800 mm wheelbase. The engine faces left there; x from its front buffer head:
//   axles 2.25 and 6.05, wheels 1.015; smokebox 0.68 - 1.25; tanks 1.25 - 3.13, 1.10 - 1.89 m high;
//   boiler top 2.17; chimney 1.08; dome 2.49, 0.68 across, 3.09 high; cab side 3.13 - 4.40, waist 2.11,
//   opening 3.55 - 4.82 up to 2.75; door 4.42 - 5.04; van 5.04 - 7.98, sliding door 5.97 - 7.02;
//   roof 3.06 - 8.18, eave 3.10; cylinder 3.98 - 4.58 at 0.50; boards 0.88 from 4.44 and 0.46 from 4.63.
// From the two photographs of 1938: the number plate (3.93, 1.40), the badge over it, the two lamps on the beam,
// and the chimney, which ends 3.8 m up where the builder's view shows 3.6. The far side, both ends
// and the cab's fittings are in no photograph. See docs/models/steam-locomotives.md.
//
// Every length is in metres from the front buffer heads rearward, y up from the rail top, z to the right.

import { couplingAndHose, csdPalette, grabRail, onEnd } from "./csdSteamParts.ts";
import { endText, hoop, line, lying, onSide, panel, pipe, rounded, sheet, sideText, turned, type Place } from "./fr241pParts.ts";
import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { MotionPiece, SteamWheel } from "./steamGear.ts";
import type { LocoSpec } from "./steamLoco.ts";
import { Steam, type Pt } from "./steamParts.ts";

export const M112_NUMBER = "M 112.001";

const LENGTH = 8.4;
/** The outer faces of the two buffer beams. */
const BEAM = 0.64;
const REAR_BEAM = 7.8;
const DRIVER = 2.25;
const CARRIER = 6.05;
const WHEEL = 1.015;
/** The body sides' plane, the deck it stands on. */
const Z = 1.1;
const DECK = 1.1;
const SMOKEBOX = { x1: 1.0, throat: 1.27 };
const BOILER = { y: 1.62, r: 0.55 };
const TANK = { x0: 1.25, x1: 3.13, top: 1.89 };
const CAB = { x0: 3.13, pillar: 3.55, post: 4.84, x1: 5.04, waist: 2.11, door: 4.42, head: 2.75 };
const VAN = { x0: 5.04, x1: 7.98, door: [5.97, 7.02] as const };
const EAVE = 3.1;
const CROWN = 3.34;
const ROOF = { x0: 3.06, x1: 8.18, half: 1.24 };
const CHIMNEY = { x: 1.08, top: 3.84 };
const DOME = { x: 2.49, top: 3.09, r: 0.34 };

/** The roof's underside at z: an arch from eave to eave. */
const arch = (z: number): number => EAVE + (CROWN - 0.05 - EAVE) * (1 - (z / ROOF.half) ** 2);

/** Pyramid rivet heads at the outline points, standing out along `n`. */
function rivets(t: Steam, mt: string, at: Place, pts: readonly Pt[], n: Vec3, r = 0.012, h = 0.009): void {
  const out: Vec3[] = [];
  for (const [u, v] of pts) {
    // the foot 3 mm inside the plate: no open edge at a grazing look
    const foot = (p: Vec3): Vec3 => [p[0] - n[0] * 0.003, p[1] - n[1] * 0.003, p[2] - n[2] * 0.003];
    const q = [foot(at([u - r, v - r])), foot(at([u + r, v - r])), foot(at([u + r, v + r])), foot(at([u - r, v + r]))];
    const c = at([u, v]);
    const tip: Vec3 = [c[0] + n[0] * h, c[1] + n[1] * h, c[2] + n[2] * h];
    for (let k = 0; k < 4; k++) out.push(q[k]!, q[(k + 1) % 4]!, tip);
  }
  t.m.facets(mt, out, n);
}

/** Points from a to b, `n` of them, both ends included. */
const run = (a: Pt, b: Pt, n: number): Pt[] => Array.from({ length: n }, (_, i): Pt => [a[0] + ((b[0] - a[0]) * i) / (n - 1), a[1] + ((b[1] - a[1]) * i) / (n - 1)]);

/**
 * Horizontal boards filling u0..u1, y0..y1 of a wall: each a strip with a narrow dark groove over
 * it, side by side in the wall's plane, so no line lies over another face.
 */
function boards(t: Steam, at: Place, u0: number, u1: number, y0: number, y1: number, n: Vec3): void {
  const k = Math.round((y1 - y0) / 0.1);
  const p = (y1 - y0) / k;
  for (let i = 0; i < k; i++) {
    const [a, b] = [y0 + i * p, y0 + (i + 1) * p];
    const c = i < k - 1 ? b - 0.014 : b;
    sheet(t, i % 3 === 1 ? "coachDark" : "coach", at, [[u0, a], [u1, a], [u1, c], [u0, c]], n);
    if (c < b) sheet(t, "groove", at, [[u0, c], [u1, c], [u1, b], [u0, b]], n);
  }
}

// --- the front ------------------------------------------------------------------------------------

/** A smokebox section: the boiler's arch over straight sides `half` out (a cap needs half = r) down to the deck. */
function hood(r: number, half: number): Pt[] {
  const out: Pt[] = [[half, DECK], [half, 1.34]];
  for (const d of [0, 18, 36, 54, 72]) { const a = (d * Math.PI) / 180; out.push([r * Math.cos(a), BOILER.y + r * Math.sin(a)]); }
  out.push([0, BOILER.y + r]);
  return [...out, ...out.slice(0, -1).reverse().map(([z, y]): Pt => [-z, y])];
}

/** The smokebox's front plate bellies forward: source x by height. */
const frontX = (y: number): number => 0.675 + Math.max(0, y - 1.66) ** 2 * 0.4 + Math.max(0, 1.5 - y) ** 2 * 0.1;

function smokebox(t: Steam): void {
  const m = t.m;
  const y0 = 1.63;
  const A = hood(0.57, 0.6);
  const B = hood(0.55, 0.42);
  m.scope("smokebox", () => {
    const V = (p: Pt, x: number): Vec3 => [t.X(x), p[1], p[0]];
    const strip = (mt: string, p: readonly Pt[], xp: (y: number) => number, q: readonly Pt[], xq: number, k: number) => {
      for (let i = 0; i + 1 < p.length; i++) {
        const [a, b, c, d] = [V(p[i]!, xp(p[i]![1])), V(p[i + 1]!, xp(p[i + 1]![1])), V(q[i + 1]!, xq), V(q[i]!, xq)];
        m.facets(mt, [a, b, c, a, c, d], [k, (a[1] + b[1]) / 2 - y0 + 0.02, (a[2] + b[2]) / 2]);
      }
    };
    strip("smokebox", A, (y) => frontX(y) + 0.02, A, SMOKEBOX.x1, 0);
    // behind it the wrapper turns in under the boiler: the dark nook ahead of the tanks
    strip("nook", A, () => SMOKEBOX.x1, B, SMOKEBOX.throat, -0.2);
    // the front plate, riveted round its edge, down to the deck
    const inner = A.map(([z, y]): Pt => { const a = Math.atan2(y - y0, z); return [0.44 * Math.cos(a), y0 + 0.44 * Math.sin(a)]; });
    for (let i = 0; i + 1 < A.length; i++) {
      const [a, b, c, d] = [A[i]!, A[i + 1]!, inner[i + 1]!, inner[i]!].map((p) => V(p, frontX(p[1])));
      m.facets("smokebox", [a!, b!, c!, a!, c!, d!], [1, 0, 0]);
      m.facets("smokebox", [V(A[i]!, frontX(A[i]![1])), V(A[i + 1]!, frontX(A[i + 1]![1])), V(A[i + 1]!, frontX(A[i + 1]![1]) + 0.02), V(A[i]!, frontX(A[i]![1])), V(A[i + 1]!, frontX(A[i + 1]![1]) + 0.02), V(A[i]!, frontX(A[i]![1]) + 0.02)], [0, (A[i]![1] + A[i + 1]![1]) / 2 - y0 + 0.02, (A[i]![0] + A[i + 1]![0]) / 2]);
    }
    const foot = [A[0]!, inner[0]!, inner[inner.length - 1]!, A[A.length - 1]!].map((p) => V(p, frontX(p[1])));
    m.facets("smokebox", [foot[0]!, foot[1]!, foot[2]!, foot[0]!, foot[2]!, foot[3]!], [1, 0, 0]);
    const low = inner.length - 1;
    m.facets("smokebox", [V(inner[0]!, frontX(inner[0]![1])), V([0, y0 - 0.44], frontX(y0 - 0.44)), V(inner[low]!, frontX(inner[low]![1]))], [1, 0, 0]);
    const rim: Pt[] = [];
    for (let i = 0; i <= 14; i++) { const a = (-0.12 + (i / 14) * (Math.PI + 0.24)); rim.push([0.525 * Math.cos(a), y0 + 0.525 * Math.sin(a)]); }
    for (const s of [-1, 1]) for (const y of [1.16, 1.27, 1.38]) rim.push([s * 0.56, y]);
    rivets(t, "strap", ([z, y]) => [t.X(frontX(y) + 0.004), y, z], rim, [1, 0, 0]);
    for (const s of [-1, 1]) {
      rivets(t, "strap", onSide(t, s, 0.602), run([0.94, 1.15], [0.94, 1.33], 3), [0, 0, s]);
      // the upright iron on the wrapper, and the lamp iron on top
      t.sideBox("strap", s, 0.88, 0.91, 1.12, 1.56, 0.6, 0.625);
    }
    m.rod("strap", [t.X(0.8), 2.15, 0], [t.X(0.8), 2.5, 0], 0.014, 4);
  });
  m.scope("smokebox door", () => {
    const c = (k: number) => ngon(20, k, Math.PI / 20, 0, y0);
    const rows: Pt[] = [[0.45, 0.77], [0.45, 0.655], [0.42, 0.64], [0.3, 0.605], [0.13, 0.59]];
    rows.slice(1).forEach(([r, x], i) => hoop(t, "door", rows[i]![1], c(rows[i]![0]), x, c(r), i === 3));
    // two strap hinges from the left, the dart's ring handle with its two levers
    const skin = (r: number) => (r > 0.3 ? 0.605 + ((r - 0.3) / 0.12) * 0.035 : 0.59 + (r / 0.3) * 0.015);
    for (const dy of [-0.2, 0.2]) {
      const zs = [0.02, -0.16, -0.3, -0.4];
      for (let i = 0; i + 1 < zs.length; i++) {
        const P = (z: number, d: number): Vec3 => [t.X(skin(Math.hypot(z, dy)) - 0.016), y0 + dy + d, z];
        m.slab("strap", [P(zs[i]!, -0.026), P(zs[i]!, 0.026), P(zs[i + 1]!, 0.026), P(zs[i + 1]!, -0.026)], [-0.03, 0, 0]);
      }
      m.rod("strap", [t.X(0.63), y0 + dy - 0.05, -0.465], [t.X(0.63), y0 + dy + 0.05, -0.465], 0.022, 6);
    }
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.2;
      if (Math.cos(a) < -0.85) continue;
      const P = (r: number, w: number): Vec3 => [t.X(0.632), y0 + r * Math.sin(a) + w * Math.cos(a), r * Math.cos(a) - w * Math.sin(a)];
      m.slab("strap", [P(0.39, -0.02), P(0.39, 0.02), P(0.475, 0.02), P(0.475, -0.02)], [-0.05, 0, 0]);
    }
    hoop(t, "steel", 0.6, ngon(8, 0.035, 0, 0, y0), 0.5, ngon(8, 0.03, 0, 0, y0), true);
    const ring = ngon(12, 0.13, 0, 0, y0).map(([z, y]): [number, number, number] => [0.535, y, z]);
    pipe(t, "steel", [...ring, ring[0]!], 0.012, 4);
    for (const a of [0.3, 0.3 + Math.PI / 2]) m.rod("steel", [t.X(0.535), y0 - 0.13 * Math.sin(a), -0.13 * Math.cos(a)], [t.X(0.535), y0 + 0.13 * Math.sin(a), 0.13 * Math.cos(a)], 0.01, 4);
    m.rod("steel", [t.X(0.51), y0 + 0.02, -0.02], [t.X(0.5), y0 - 0.2, 0.07], 0.012, 5);
  });
}

function chimney(t: Steam): void {
  const { x, top } = CHIMNEY;
  t.m.scope("chimney", () => {
    // a flared foot, the clamping ring, the shaft widening to its rolled lip
    turned(t, "smokebox", x, 0, [[0.21, 2.06], [0.19, 2.2], [0.14, 2.38], [0.125, 2.4]], 16);
    turned(t, "strap", x, 0, [[0.115, 2.385], [0.185, 2.405], [0.185, 2.425], [0.12, 2.45]], 16);
    turned(t, "smokebox", x, 0, [[0.115, 2.44], [0.165, top - 0.06], [0.2, top - 0.045], [0.185, top]], 16);
    sheet(t, "inside", ([u, v]) => [t.X(x) + u, top + 0.003, v], ngon(12, 0.15, 0, 0, 0) as Pt[], [0, 1, 0]);
    t.m.emit("smoke", [t.X(x), top + 0.01, 0], 0.15);
  });
}

/** A beam at either end: plate with its bolts and number, slender buffers, coupling, hoses, steps. */
function beam(t: Steam, e: number, face: number, head: number): void {
  const m = t.m;
  const out = (d: number) => face - e * d;
  m.scope(e > 0 ? "front draw gear" : "rear draw gear", () => {
    t.box("beam", face, out(-0.07), 0.86, 1.135, -1.16, 1.16);
    const at = onEnd(t, e, face, 0.002);
    rivets(t, "strap", at, [-1.1, -0.66, -0.3, 0.3, 0.66, 1.1].flatMap((z): Pt[] => [[z, 0.9], [z, 1.095]]), [e, 0, 0], 0.016, 0.012);
    for (const k of [-1, 1]) endText(t, "letter", e, k * e > 0 ? "M 112" : "001", face - e * 0.003, k * 0.54, 0.955, 0.1, 0.05, 0.016, 0.014);
    m.scope("buffers", () => {
      const D = Math.abs(face - head);
      for (const z of [-0.875, 0.875]) {
        const c = (r: number, n = 8) => ngon(n, r, 0, z, 1.045);
        t.box("strap", face + e * 0.004, out(0.025), 0.9, 1.19, z - 0.14, z + 0.14);
        rivets(t, "steel", onEnd(t, e, out(0.025), 0.001), [[z - 0.105, 0.94], [z + 0.105, 0.94], [z - 0.105, 1.15], [z + 0.105, 1.15]], [e, 0, 0], 0.014, 0.012);
        // the long tapering sleeve, its collar, the thin rod, the thin head
        hoop(t, "black", out(0.025), c(0.095), out(D * 0.3), c(0.085));
        hoop(t, "black", out(D * 0.3), c(0.085), out(D * 0.62), c(0.055));
        hoop(t, "strap", out(D * 0.62), c(0.07), out(D * 0.67), c(0.07), true);
        hoop(t, "steel", out(D * 0.67), c(0.034, 8), out(D - 0.05), c(0.034, 8));
        hoop(t, "headMetal", out(D - 0.07), c(0.06, 14), out(D - 0.035), c(0.18, 14), true);
        hoop(t, "headMetal", out(D - 0.035), c(0.18, 14), out(D - 0.012), c(0.18, 14));
        hoop(t, "headMetal", out(D - 0.012), c(0.18, 14), head, c(0.14, 14), true);
      }
    });
    couplingAndHose(t, e, face);
    for (const s of [-1, 1]) {
      // the shunter's stirrup under each corner and the grip over it
      const z = s * 1.03;
      pipe(t, "black", [[out(-0.03), 0.88, z + 0.1], [out(-0.03), 0.52, z + 0.1], [out(-0.03), 0.52, z - 0.12], [out(-0.03), 0.88, z - 0.12]], 0.014, 4);
      t.box("black", out(0.06), out(-0.14), 0.505, 0.525, z - 0.14, z + 0.12);
      pipe(t, "strap", [[out(0), 0.9, s * 0.42], [out(0.06), 0.87, s * 0.42], [out(0.06), 0.87, s * 0.66], [out(0), 0.9, s * 0.66]], 0.01, 4);
    }
  });
}

/** An oil lamp on the beam: a round body with its chimney on top, a brass rim, the lens looking out along e. */
function lamp(t: Steam, e: number, x: number, y: number, z: number, foot: number): void {
  const m = t.m;
  m.scope("lamp", () => {
    const back = (d: number) => x + e * d;
    t.box("black", back(0.03), back(0.17), foot, y - 0.07, z - 0.05, z + 0.05);
    hoop(t, "black", back(0.01), ngon(10, 0.105, 0, z, y), back(0.17), ngon(10, 0.105, 0, z, y));
    sheet(t, "black", onEnd(t, e, back(0.17)), ngon(10, 0.105, 0, z, y) as Pt[], [-e, 0, 0]);
    turned(t, "black", back(0.1), z, [[0.055, y + 0.09], [0.055, y + 0.15], [0.075, y + 0.155], [0.03, y + 0.19]], 8);
    hoop(t, "brass", back(0.004), ngon(10, 0.086, 0, z, y), back(0.01), ngon(10, 0.105, 0, z, y));
    sheet(t, "lampHead", onEnd(t, e, back(0.004)), ngon(10, 0.086, 0, z, y) as Pt[], [e, 0, 0]);
    // the red pane for the train's end, in the lamp's foot
    sheet(t, "lampTail", onEnd(t, e, back(0.03), 0.001), ngon(8, 0.034, 0, z, 1.21) as Pt[], [e, 0, 0]);
  });
}

// --- boiler and tanks -----------------------------------------------------------------------------

function boiler(t: Steam): void {
  const m = t.m;
  const { y, r } = BOILER;
  const half = (k: number): Pt[] => Array.from({ length: 11 }, (_, i): Pt => { const a = (i / 10) * Math.PI; return [k * Math.cos(a), y + k * Math.sin(a)]; });
  const skin = (mt: string, x0: number, x1: number, k: number) => {
    const c = half(k);
    for (let i = 0; i + 1 < c.length; i++) {
      const P = (p: Pt, x: number): Vec3 => [t.X(x), p[1], p[0]];
      const [a, b] = [c[i]!, c[i + 1]!];
      m.facets(mt, [P(a, x0), P(b, x0), P(b, x1), P(a, x0), P(b, x1), P(a, x1)], [0, (a[1] + b[1]) / 2 - y, (a[0] + b[0]) / 2]);
    }
  };
  m.scope("barrel", () => {
    skin("paint", SMOKEBOX.throat, TANK.x1, r);
  });
  m.scope("boiler bands", () => {
    for (const x of [1.3, 1.87, 3.0]) {
      skin("strap", x - 0.028, x + 0.028, r + 0.009);
      const c = half(r);
      const o = half(r + 0.009);
      for (const [x1, n] of [[x - 0.028, 1], [x + 0.028, -1]] as const) for (let i = 0; i + 1 < c.length; i++) {
        const P = (p: Pt): Vec3 => [t.X(x1), p[1], p[0]];
        m.facets("strap", [P(c[i]!), P(c[i + 1]!), P(o[i + 1]!), P(c[i]!), P(o[i + 1]!), P(o[i]!)], [n, 0, 0]);
      }
    }
  });
  m.scope("domes", () => {
    const { x, top } = DOME;
    const R = DOME.r;
    // a tall bell: the flange sitting on the barrel, upright sides, a round crown
    turned(t, "paint", x, 0, [[R + 0.11, 1.98], [R + 0.05, 2.15], [R, 2.3], [R, 2.72], [R * 0.94, 2.86], [R * 0.72, 3.0], [R * 0.25, top]], 20);
  });
  m.scope("dome plate", () => {
    // the maker's brass plate on each flank, bent to the bell
    for (const s of [-1, 1]) {
      const a = (k: number, off: number, v: number): Vec3 => [t.X(DOME.x) + (DOME.r + off) * Math.sin(k), v, s * (DOME.r + off) * Math.cos(k)];
      const quad = (p: Vec3, q: Vec3, u: Vec3, v: Vec3, n: Vec3) => m.facets("brass", [p, q, u, p, u, v], n);
      for (const [k0, k1] of [[-0.47, -0.157], [-0.157, 0.157], [0.157, 0.47]] as const) {
        quad(a(k0, 0.008, 2.5), a(k1, 0.008, 2.5), a(k1, 0.008, 2.63), a(k0, 0.008, 2.63), [0, 0, s]);
        quad(a(k0, 0.008, 2.63), a(k1, 0.008, 2.63), a(k1, -0.02, 2.63), a(k0, -0.02, 2.63), [0, 1, 0]);
        quad(a(k0, 0.008, 2.5), a(k1, 0.008, 2.5), a(k1, -0.02, 2.5), a(k0, -0.02, 2.5), [0, -1, 0]);
      }
      for (const k of [-0.47, 0.47]) quad(a(k, 0.008, 2.5), a(k, 0.008, 2.63), a(k, -0.02, 2.63), a(k, -0.02, 2.5), [Math.sign(k), 0, 0]);
    }
  });
  m.scope("safety valve", () => {
    const { x, top } = DOME;
    turned(t, "brass", x, 0, [[0.085, top - 0.04], [0.085, top + 0.015], [0.055, top + 0.03], [0.055, top + 0.09], [0.07, top + 0.1], [0.03, top + 0.13]], 10);
    // its lever back to the spring balance, which stands on the boiler
    t.box("steel", x - 0.06, x + 0.46, top + 0.11, top + 0.14, -0.012, 0.012);
    m.rod("steel", [t.X(x + 0.45), 2.15, 0], [t.X(x + 0.45), top + 0.19, 0], 0.009, 4);
    m.rod("brass", [t.X(x + 0.45), 2.45, 0], [t.X(x + 0.45), 2.84, 0], 0.024, 8);
  });
  m.scope("boiler pipes", () => {
    for (const s of [-1, 1]) {
      // the blower pipe from the cab along the crown into the chimney's foot
      pipe(t, "copper", [[CAB.x0, 2.1, s * 0.34], [2.95, 2.1, s * 0.34], [2.86, 2.07, s * 0.42], [2.1, 2.07, s * 0.42], [2.0, 2.13, s * 0.3], [1.36, 2.13, s * 0.3], [1.27, 2.24, s * 0.22], [1.2, 2.24, s * 0.14]], 0.014, 4);
      // the feed: clack valve on the barrel's shoulder, its pipe down behind the tank's top
      m.rod("brass", [t.X(1.62), 1.97, s * 0.42], [t.X(1.62), 2.09, s * 0.52], 0.035, 7);
      m.rod("brass", [t.X(1.62), 2.06, s * 0.52], [t.X(1.62), 1.87, s * 0.56], 0.02, 6, false);
      m.rod("brass", [t.X(1.62), 2.09, s * 0.52], [t.X(1.62), 2.13, s * 0.52], 0.03, 7);
      pipe(t, "copper", [[1.62, 1.9, s * 0.56], [1.7, 1.92, s * 0.6], [2.2, 1.92, s * 0.62], [CAB.x0, 1.92, s * 0.62]], 0.017, 4);
      // handrail on three stanchions
      const y1 = 2.0;
      const z1 = Math.sqrt(r * r - (y1 - y) * (y1 - y));
      m.rod("steel", [t.X(1.05), y1, s * (z1 + 0.07)], [t.X(2.0), y1, s * (z1 + 0.07)], 0.011, 5);
      for (const x of [1.1, 1.52, 1.95]) m.rod("steel", [t.X(x), y1, s * (z1 - 0.01)], [t.X(x), y1, s * (z1 + 0.07)], 0.007, 4, false);
    }
  });
}

function tanks(t: Steam): void {
  const m = t.m;
  m.scope("side tanks", () => {
    for (const s of [-1, 1]) {
      // plan: the front corner rounded; the top's outer edge rolled
      const plan: Pt[] = [[TANK.x0, 0.42], [TANK.x0, Z - 0.09], [TANK.x0 + 0.03, Z - 0.03], [TANK.x0 + 0.09, Z], [TANK.x1, Z]];
      const P = (p: Pt, y: number, d: number): Vec3 => [t.X(p[0] + (p[1] < Z ? d : 0)), y, s * (p[1] - (p[1] > 0.5 ? d : 0))];
      const rows: Pt[] = [[DECK, 0], [TANK.top - 0.035, 0], [TANK.top, 0.035]];
      for (let i = 0; i + 1 < plan.length; i++) for (let j = 0; j + 1 < rows.length; j++) {
        const [a, b] = [plan[i]!, plan[i + 1]!];
        const q = [P(a, rows[j]![0], rows[j]![1]), P(b, rows[j]![0], rows[j]![1]), P(b, rows[j + 1]![0], rows[j + 1]![1]), P(a, rows[j + 1]![0], rows[j + 1]![1])];
        m.facets("paint", [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], [b[1] - a[1], j, s * (b[0] - a[0])]);
      }
      const top = plan.map((p) => P(p, TANK.top, 0.035));
      const back = P([TANK.x1, 0.42], TANK.top, 0);
      const ring = [...top, back];
      m.facets("paint", ring.slice(2).flatMap((q, i): Vec3[] => [ring[0]!, ring[i + 1]!, q]), [0, 1, 0]);
      // rivets along the foot angle, round the front edge, and the stay bolts on the flank
      const at = onSide(t, s, Z + 0.001);
      rivets(t, "paintLight", at, [...run([1.4, 1.135], [3.06, 1.135], 13), [1.64, 1.33], [1.64, 1.6], [2.02, 1.47], [2.62, 1.33], [2.62, 1.6], [2.95, 1.47]], [0, 0, s]);
      // filler lid with its hoop, on the top
      turned(t, "strap", 2.3, s * 0.84, [[0.13, TANK.top - 0.005], [0.13, TANK.top + 0.022], [0.1, TANK.top + 0.03]], 12);
      pipe(t, "steel", [[2.25, TANK.top + 0.025, s * 0.84], [2.26, TANK.top + 0.075, s * 0.84], [2.34, TANK.top + 0.075, s * 0.84], [2.35, TANK.top + 0.025, s * 0.84]], 0.008, 4);
    }
  });
}

// --- cab ------------------------------------------------------------------------------------------

/** The rounding of an opening's corner: the sheet left between the corner (x, y) and the arc, `dx`, `dy` the way into the opening. */
function corner(t: Steam, mt: string, s: number, x: number, y: number, dx: number, dy: number, r: number, z0: number, z1: number): void {
  const arc: Pt[] = [0, 1, 2, 3].map((i): Pt => { const a = (i * Math.PI) / 6; return [x + dx * r * (1 - Math.sin(a)), y + dy * r * (1 - Math.cos(a))]; });
  for (let i = 0; i < 3; i++) {
    for (const [z, k] of [[z1, 1], [z0, -1]] as const) sheet(t, mt, onSide(t, s, z), [[x, y], arc[i]!, arc[i + 1]!], [0, 0, s * k]);
    const [a, b] = [arc[i]!, arc[i + 1]!];
    const V = (p: Pt, z: number): Vec3 => [t.X(p[0]), p[1], s * z];
    t.m.facets(mt, [V(a, z0), V(b, z0), V(b, z1), V(a, z0), V(b, z1), V(a, z1)], [-dx, dy, 0]);
  }
}

function cab(t: Steam): void {
  const m = t.m;
  const [zi, zo] = [Z - 0.03, Z];
  const { x0, pillar, post, x1, waist, door, head } = CAB;
  m.scope("cab sides", () => {
    for (const s of [-1, 1]) {
      t.sideBox("paint", s, x0, door - 0.02, DECK, waist, zi, zo);
      t.sideBox("paint", s, x0, pillar, waist, EAVE + 0.04, zi, zo);
      t.sideBox("paint", s, pillar, post, head, EAVE + 0.04, zi, zo);
      t.sideBox("paint", s, post, x1, waist, EAVE + 0.04, zi, zo);
      corner(t, "paint", s, pillar, head, 1, -1, 0.17, zi, zo);
      corner(t, "paint", s, pillar, waist, 1, 1, 0.1, zi, zo);
      corner(t, "paint", s, post, head, -1, -1, 0.05, zi, zo);
      // the wooden arm rest along the waist, the angle at the front corner
      t.sideBox("wood", s, x0 + 0.02, door - 0.01, waist - 0.02, waist + 0.03, zo - 0.045, zo + 0.022);
      t.sideBox("paint", s, x0 - 0.012, x0 + 0.05, DECK, EAVE, zo - 0.02, zo + 0.012);
      const at = onSide(t, s, zo + 0.001);
      rivets(t, "paintLight", at, [...run([3.24, 1.135], [4.34, 1.135], 9), ...run([4.2, 1.24], [4.2, 2.02], 6), ...run([3.24, 2.2], [3.24, 3.0], 6)], [0, 0, s]);
      // the door, a step back from the side: its panel, hinges, latch and capping
      t.sideBox("paint", s, door - 0.035, x1 - 0.002, DECK + 0.015, waist - 0.03, zo - 0.05, zo - 0.02);
      t.sideBox("wood", s, door - 0.008, x1 - 0.004, waist - 0.035, waist + 0.005, zo - 0.065, zo - 0.005);
      line(t, "paintLight", onSide(t, s, zo - 0.0185), [0, 0, s], rounded(door + 0.07, x1 - 0.09, DECK + 0.1, waist - 0.12, 0.03, 1), 0.016, { closed: true });
      for (const y of [1.32, 1.86]) t.sideBox("strap", s, x1 - 0.16, x1, y - 0.02, y + 0.02, zo - 0.022, zo + 0.008);
      m.rod("brass", [t.X(door + 0.05), 1.72, s * (zo - 0.03)], [t.X(door + 0.05), 1.72, s * (zo + 0.03)], 0.014, 6);
      m.rod("brass", [t.X(door + 0.05), 1.72, s * (zo + 0.022)], [t.X(door + 0.15), 1.7, s * (zo + 0.022)], 0.01, 5);
      // polished grab rails either side of the door
      grabRail(t, "steel", [door - 0.1, 1.26, s * (zo + 0.055)], [door - 0.1, 2.03, s * (zo + 0.055)], [0, 0, -s * 0.06], 0.013);
      grabRail(t, "steel", [x1 + 0.02, 1.26, s * (zo + 0.075)], [x1 + 0.02, 2.5, s * (zo + 0.075)], [0, 0, -s * 0.08], 0.013);
      // the bracket under the eave at the front corner
      m.slab("paint", [[x0 - 0.012, EAVE - 0.02], [x0 - 0.06, EAVE - 0.01], [x0 - 0.012, EAVE - 0.26]].map(([x, y]): Vec3 => [t.X(x!), y!, s * (zo + 0.005)]), [0, 0, -s * 0.02]);
    }
  });
  m.scope("cab front", () => {
    const [a, b] = [x0, x0 + 0.03];
    const [w0, w1, y0, y1] = [0.46, 0.9, 2.3, 2.76];
    t.box("paint", a, b, DECK, y0, -zi, zi);
    t.box("paint", a, b, y0, y1, -w0, w0);
    for (const s of [-1, 1]) {
      t.sideBox("paint", s, a, b, y0, y1, w1, zi);
      // a round-cornered pane in a brass ring each side of the dome
      t.sideBox("glass", s, a + 0.01, a + 0.018, y0, y1, w0, w1);
      const o = rounded(s > 0 ? w0 : -w1, s > 0 ? w1 : -w0, y0, y1, 0.1, 3);
      const wall = rounded(s > 0 ? w0 : -w1, s > 0 ? w1 : -w0, y0, y1, 0.0001, 3);
      for (const [x, e] of [[a - 0.004, 1], [b + 0.004, -1]] as const) {
        const at = onEnd(t, e, x);
        const f: Vec3[] = [];
        for (let i = 0; i < o.length; i++) {
          const j = (i + 1) % o.length;
          f.push(at(o[i]!), at(o[j]!), at(wall[j]!), at(o[i]!), at(wall[j]!), at(wall[i]!));
        }
        m.facets("paint", f, [e, 0, 0]);
        line(t, "brass", onEnd(t, e, x, 0.006), [e, 0, 0], o, 0.03, { closed: true });
      }
    }
    // the gable over the windows, under the roof's arch
    const zs = [-1, -0.66, -0.33, 0, 0.33, 0.66, 1].map((k) => k * zi);
    t.section("paint", a, b, [[zi, y1], ...zs.slice().reverse().map((z): Pt => [z, arch(z) + 0.012]), [-zi, y1]]);
  });
  m.scope("cab floor", () => {
    t.box("wood", x0 + 0.02, x1, DECK - 0.004, DECK + 0.02, -zi - 0.006, zi + 0.006);
  });
  backhead(t);
}

/** The fireman's side of the boiler: backhead with its fittings, the reversing lever, the brake column, the coal box. */
function backhead(t: Steam): void {
  const m = t.m;
  const x = 3.46;
  const on = onEnd(t, -1, x, 0.003);
  m.scope("backhead", () => {
    const sec = hood(0.5, 0.5).map(([z, y]): Pt => [z, y - 0.02]);
    t.section("backplate", CAB.x0 + 0.02, x, sec.map(([z, y]): Pt => [z, Math.max(DECK + 0.02, y)]));
    rivets(t, "strap", on, [25, 50, 75, 105, 130, 155].map((d): Pt => { const a = (d * Math.PI) / 180; return [0.44 * Math.cos(a), BOILER.y - 0.02 + 0.44 * Math.sin(a)]; }), [-1, 0, 0]);
    // fire door, its latch and the tray under it
    lying(t, "strap", 0, 1.42, [[0.17, x - 0.005], [0.17, x + 0.025], [0.13, x + 0.04]], 12);
    t.box("steel", x + 0.035, x + 0.055, 1.41, 1.435, -0.06, 0.2);
    t.box("strap", x, x + 0.16, 1.16, 1.185, -0.2, 0.2);
    // regulator: a long handle across the head
    lying(t, "brass", 0, 1.86, [[0.05, x - 0.005], [0.05, x + 0.05], [0.03, x + 0.09]], 8);
    m.rod("steel", [t.X(x + 0.075), 1.86, 0], [t.X(x + 0.075), 1.72, -0.3], 0.014, 5);
    m.rod("wood", [t.X(x + 0.075), 1.72, -0.3], [t.X(x + 0.075), 1.695, -0.37], 0.02, 6);
    for (const s of [-1, 1]) {
      // water gauge and try cocks
      m.rod("brass", [t.X(x + 0.06), 1.62, s * 0.3], [t.X(x + 0.06), 1.84, s * 0.3], 0.013, 6);
      for (const y of [1.62, 1.84]) m.rod("brass", [t.X(x - 0.005), y, s * 0.3], [t.X(x + 0.08), y, s * 0.3], 0.02, 6);
      // the injector steam valves with their wheels, and the pipes up from them
      m.rod("brass", [t.X(x - 0.06), 2.05, s * 0.24], [t.X(x - 0.06), 2.2, s * 0.24], 0.028, 7);
      pipe(t, "copper", [[x - 0.06, 2.19, s * 0.24], [x + 0.02, 2.19, s * 0.4], [x + 0.02, 2.05, s * 0.56], [x + 0.02, DECK + 0.02, s * 0.56]], 0.015, 5);
      lying(t, "handRed", s * 0.24, 2.17, [[0.055, x - 0.02], [0.055, x - 0.005]], 8);
      // the injector itself, low on the wall
      lying(t, "brass", s * 0.6, 1.5, [[0.03, x - 0.14], [0.045, x - 0.08], [0.045, x + 0.02], [0.03, x + 0.07]], 8);
    }
    // two gauges over the head
    for (const [z, r] of [[-0.13, 0.085], [0.14, 0.065]] as const) {
      lying(t, "brass", z, 2.42, [[r, x - 0.25], [r, x - 0.21]], 12);
      sheet(t, "letter", onEnd(t, -1, x - 0.21, 0.003), ngon(12, r * 0.82, 0, z, 2.42) as Pt[], [-1, 0, 0]);
      line(t, "black", onEnd(t, -1, x - 0.21, 0.006), [-1, 0, 0], [[z, 2.42], [z + r * 0.45, 2.42 + r * 0.45]], 0.01);
      m.rod("copper", [t.X(x - 0.24), 2.12, z], [t.X(x - 0.24), 2.42 - r, z], 0.01, 4);
    }
  });
  m.scope("cab controls", () => {
    // the reversing lever in its notched quadrant on the driver's right, the screw brake column on the left
    t.box("strap", 3.62, 3.98, 1.5, 1.56, 0.8, 0.83);
    m.rod("steel", [t.X(3.86), DECK + 0.02, 0.86], [t.X(3.72), 2.0, 0.86], 0.018, 5);
    m.rod("wood", [t.X(3.74), 1.9, 0.86], [t.X(3.71), 2.07, 0.86], 0.024, 6);
    m.rod("strap", [t.X(3.72), DECK + 0.02, -0.84], [t.X(3.72), 2.42, -0.84], 0.024, 6);
    lying(t, "steel", -0.84, 2.42, [[0.02, 3.6], [0.02, 3.84]], 6);
    m.rod("wood", [t.X(3.62), 2.42, -0.84], [t.X(3.62), 2.55, -0.84], 0.018, 6);
  });
  m.scope("coal box", () => {
    // against the van's wall, its lumps heaped over the front board
    t.box("backplate", 4.52, 4.56, DECK + 0.02, 1.72, -0.5, 0.5);
    for (const s of [-1, 1]) t.sideBox("backplate", s, 4.56, 5.02, DECK + 0.02, 1.78, 0.47, 0.5);
    const g = (i: number, j: number): Vec3 => [t.X(4.56 + i * 0.1533), 1.6 + [0, 0.13, 0.08, 0.16][(i * 2 + j) % 4]! + (i === 0 || j === 0 || j === 4 ? 0 : 0.07), -0.47 + j * 0.235];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) m.facets((i + j) % 2 ? "coal" : "coalLump", [g(i, j), g(i + 1, j), g(i + 1, j + 1), g(i, j), g(i + 1, j + 1), g(i, j + 1)], [0, 1, 0]);
  });
}

// --- van and roof ---------------------------------------------------------------------------------

function van(t: Steam): void {
  const m = t.m;
  const { x0, x1 } = VAN;
  const z = Z - 0.02;
  m.scope("van body", () => {
    for (const s of [-1, 1]) {
      const at = onSide(t, s, z);
      const n: Vec3 = [0, 0, s];
      boards(t, at, x0, x1, DECK, EAVE + 0.04, n);
      // the frame outside the boards: corner posts, the door's posts, the sill and the head
      for (const [a, b] of [[x0, x0 + 0.08], [5.84, 5.92], [x1 - 0.1, x1 + 0.004]] as const) t.sideBox("frameGreen", s, a, b, DECK, EAVE + 0.035, z - 0.008, Z + 0.012);
      t.sideBox("frameGreen", s, x0 + 0.08, x1 - 0.1, EAVE - 0.09, EAVE + 0.035, z - 0.008, Z + 0.004);
      rivets(t, "strap", onSide(t, s, Z + 0.013), [x0 + 0.04, 5.88, x1 - 0.05].flatMap((x) => run([x, 1.25], [x, 2.9], 5)), n, 0.014, 0.01);
    }
    // the wall to the cab, with the guard's door in it
    const front = onEnd(t, 1, x0);
    sheet(t, "backplate", front, [[-Z + 0.03, DECK], [Z - 0.03, DECK], [Z - 0.03, EAVE + 0.05], [-Z + 0.03, EAVE + 0.05]], [1, 0, 0]);
    const zs = [-1, -0.5, 0, 0.5, 1].map((k) => k * (Z - 0.03));
    sheet(t, "backplate", front, [...zs.map((q): Pt => [q, arch(q) + 0.012]), [Z - 0.03, EAVE + 0.05], [-Z + 0.03, EAVE + 0.05]], [1, 0, 0]);
    line(t, "strap", onEnd(t, 1, x0, 0.004), [1, 0, 0], [[0.52, DECK + 0.02], [0.52, 2.9], [1.02, 2.9], [1.02, DECK + 0.02]], 0.03);
    m.rod("brass", [t.X(x0 + 0.01), 1.95, 0.58], [t.X(x0 - 0.05), 1.95, 0.58], 0.016, 6);
  });
  m.scope("sliding doors", () => {
    const [a, b] = VAN.door;
    for (const s of [-1, 1]) {
      const at = onSide(t, s, Z + 0.045);
      const n: Vec3 = [0, 0, s];
      const [y0, y1] = [DECK + 0.01, 2.93];
      t.sideBox("coach", s, a, b, y0, y1, Z - 0.01, Z + 0.03);
      boards(t, at, a + 0.1, b - 0.07, y0 + 0.07, y1 - 0.07, n);
      // stiles and rails round the boards
      t.sideBox("frameGreen", s, a - 0.004, a + 0.1, y0 - 0.004, y1 + 0.004, Z + 0.03, Z + 0.07);
      t.sideBox("frameGreen", s, b - 0.07, b + 0.004, y0 - 0.004, y1 + 0.004, Z + 0.03, Z + 0.06);
      t.sideBox("frameGreen", s, a + 0.1, b - 0.07, y1 - 0.07, y1 + 0.004, Z + 0.03, Z + 0.06);
      t.sideBox("frameGreen", s, a + 0.1, b - 0.07, y0 - 0.004, y0 + 0.07, Z + 0.03, Z + 0.06);
      // the grab bar across it, the upright one on the post, the latch
      grabRail(t, "steel", [a + 0.08, 2.03, s * (Z + 0.115)], [b - 0.03, 2.03, s * (Z + 0.115)], [0, 0, -s * 0.06], 0.013);
      grabRail(t, "steel", [5.88, 1.24, s * (Z + 0.07)], [5.88, 2.5, s * (Z + 0.07)], [0, 0, -s * 0.065], 0.012);
      t.sideBox("strap", s, a - 0.07, a + 0.07, 1.66, 1.7, Z + 0.071, Z + 0.085);
      // head rail, and the rail it runs on with the roller straps at both corners
      t.sideBox("strap", s, a - 0.06, VAN.x1 - 0.1, 2.96, 3.0, Z + 0.004, Z + 0.075);
      t.sideBox("strap", s, a - 0.1, VAN.x1 - 0.06, DECK - 0.055, DECK - 0.02, Z + 0.006, Z + 0.085);
      for (const [c, d] of [[a + 0.05, 1], [b - 0.03, -1]] as const) {
        panel(t, "strap", s, [[c - d * 0.03, y0 - 0.03], [c + d * 0.2, y0 - 0.005], [c + d * 0.03, y0 + 0.22], [c - d * 0.03, y0 + 0.22]], Z + 0.082, 0.012);
        t.m.rod("steel", [t.X(c), DECK - 0.01, s * (Z + 0.05)], [t.X(c), DECK - 0.01, s * (Z + 0.1)], 0.035, 8);
      }
    }
  });
  m.scope("van end", () => {
    const at = onEnd(t, -1, x1);
    const n: Vec3 = [-1, 0, 0];
    const h = Z - 0.02;
    const [w, y0, y1] = [0.42, 2.12, 2.8];
    boards(t, at, -h, h, DECK, y0, n);
    for (const s of [-1, 1]) boards(t, at, s > 0 ? w : -h, s > 0 ? h : -w, y0, y1, n);
    boards(t, at, -h, h, y1, EAVE, n);
    const zs = [-1, -0.66, -0.33, 0, 0.33, 0.66, 1].map((k) => k * h);
    sheet(t, "coach", at, [...zs.map((z1): Pt => [z1, arch(z1) + 0.012]).reverse(), [-h, EAVE], [h, EAVE]], n);
    // the look-out: two panes in a wooden frame, a step inside the boards
    t.box("inside", x1 - 0.05, x1 - 0.04, y0, y1, -w, w);
    for (const s of [-1, 1]) t.box("glass", x1 - 0.03, x1 - 0.022, y0 + 0.02, y1 - 0.02, s > 0 ? 0.02 : -w + 0.02, s > 0 ? w - 0.02 : -0.02);
    for (const [a, b, c, d] of [[-w - 0.05, w + 0.05, y0 - 0.05, y0 + 0.03], [-w - 0.05, w + 0.05, y1 - 0.03, y1 + 0.05], [-w - 0.05, -w + 0.03, y0 + 0.03, y1 - 0.03], [w - 0.03, w + 0.05, y0 + 0.03, y1 - 0.03], [-0.03, 0.03, y0 + 0.03, y1 - 0.03]] as const) t.box("frameGreen", x1 - 0.045, x1 + 0.022, c, d, a, b);
    // posts, the sill, a brace each side, the two long grips and the lamp irons
    for (const s of [-1, 1]) {
      t.sideBox("frameGreen", s, x1 - 0.02, x1 + 0.018, DECK, EAVE, 0.54, 0.62);
      m.slab("frameGreen", ([[0.62, 1.14], [0.7, 1.14], [1.0, 1.98], [1.0, 2.1], [0.94, 2.1]] as Pt[]).map(([q, y]): Vec3 => [t.X(x1 + 0.016), y, s * q]), [0.03, 0, 0]);
      grabRail(t, "steel", [x1 + 0.08, 1.3, s * 0.78], [x1 + 0.08, 2.1, s * 0.78], [-0.07, 0, 0], 0.012);
    }
    t.box("frameGreen", x1 - 0.02, x1 + 0.026, DECK, DECK + 0.08, -Z + 0.1, Z - 0.1);
  });
}

function roof(t: Steam): void {
  const m = t.m;
  const { x0, x1, half } = ROOF;
  m.scope("roof", () => {
    const zs = [-1, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1].map((k) => k * half);
    const th = 0.05;
    const V = (x: number, z: number, d: number): Vec3 => [t.X(x), arch(z) + d, z];
    const quad = (mt: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3) => m.facets(mt, [a, b, c, a, c, d], n);
    const last = zs.length - 1;
    for (let i = 0; i < last; i++) {
      const [a, b] = [zs[i]!, zs[i + 1]!];
      quad("roof", V(x0, a, th), V(x0, b, th), V(x1, b, th), V(x1, a, th), [0, 1, 0]);
      quad("ceiling", V(x0, a, 0), V(x0, b, 0), V(x1, b, 0), V(x1, a, 0), [0, -1, 0]);
      for (const [x, e] of [[x0, 1], [x1, -1]] as const) quad("roofEdge", V(x, a, 0), V(x, b, 0), V(x, b, th), V(x, a, th), [e, 0, 0]);
      // the canvas's seams: battens over the arch
      for (const x of [3.95, 4.83, 5.71, 6.59, 7.47]) {
        quad("roofEdge", V(x - 0.02, a, th + 0.014), V(x - 0.02, b, th + 0.014), V(x + 0.02, b, th + 0.014), V(x + 0.02, a, th + 0.014), [0, 1, 0]);
        for (const [q, e] of [[x - 0.02, 1], [x + 0.02, -1]] as const) quad("roofEdge", V(q, a, th), V(q, b, th), V(q, b, th + 0.014), V(q, a, th + 0.014), [e, 0, 0]);
      }
    }
    for (const s of [-1, 1]) {
      quad("roofEdge", V(x0, s * half, 0), V(x1, s * half, 0), V(x1, s * half, th), V(x0, s * half, th), [0, 0, s]);
      for (const x of [3.95, 4.83, 5.71, 6.59, 7.47]) quad("roofEdge", V(x - 0.02, s * half, th), V(x + 0.02, s * half, th), V(x + 0.02, s * half, th + 0.014), V(x - 0.02, s * half, th + 0.014), [0, 0, s]);
    }
  });
  m.scope("whistle", () => {
    const y = CROWN;
    turned(t, "brass", 3.41, 0, [[0.05, y - 0.02], [0.05, y + 0.02], [0.022, y + 0.03], [0.022, y + 0.09], [0.045, y + 0.1], [0.042, y + 0.27], [0.012, y + 0.3]], 8);
    t.box("steel", 3.41, 3.56, y + 0.1, y + 0.115, -0.008, 0.008);
    m.rod("steel", [t.X(3.55), y - 0.02, 0], [t.X(3.55), y + 0.11, 0], 0.007, 4);
    turned(t, "strap", 3.58, 0.22, [[0.02, y - 0.03], [0.02, y + 0.05], [0.06, y + 0.055], [0.02, y + 0.09]], 8);
  });
}

// --- below the deck -------------------------------------------------------------------------------

/** The leaf spring over an axle box: three plates, shorter downward, in a buckle. */
function spring(t: Steam, s: number, x: number, y: number, z: number, half: number): void {
  for (let i = 0; i < 3; i++) t.sideBox(i % 2 ? "strap" : "black", s, x - half * (1 - i * 0.25), x + half * (1 - i * 0.25), y - (i + 1) * 0.025, y - i * 0.025, z, z + 0.07);
  t.sideBox("strap", s, x - 0.035, x + 0.035, y - 0.095, y + 0.015, z - 0.008, z + 0.078);
}

function below(t: Steam): void {
  const m = t.m;
  const ay = (WHEEL / 2) * Math.cos(Math.PI / 20);
  m.scope("deck", () => {
    t.box("black", 0.71, REAR_BEAM - 0.07, 1.03, DECK, -1.02, 1.02);
    // the van's floor where it overhangs the rear beam
    t.box("black", REAR_BEAM - 0.05, VAN.x1 - 0.004, DECK - 0.025, DECK + 0.012, -1.05, 1.05);
    for (const s of [-1, 1]) {
      // the deep outside sole bars, the riveted angle on them
      t.sideBox("frame", s, 0.71, REAR_BEAM - 0.07, 0.87, DECK, 1.02, 1.07);
      t.sideBox("strap", s, 0.7, VAN.x0, DECK - 0.03, DECK + 0.012, 1.06, Z + 0.016);
      t.sideBox("frame", s, VAN.x0, VAN.x1 + 0.01, DECK - 0.03, DECK + 0.004, 1.06, Z + 0.006);
      rivets(t, "strap", onSide(t, s, 1.071), [...run([0.85, 0.91], [4.25, 0.91], 15)], [0, 0, s], 0.012, 0.008);
    }
  });
  m.scope("frames", () => {
    for (const s of [-1, 1]) {
      const [a, b] = [0.855, 0.885];
      const plate = (x0: number, x1: number, y0: number, y1: number, d = 0, mt = "frame") => t.sideBox(mt, s, x0, x1, y0, y1, a + d, b + d);
      // ahead of the axle: two legs spreading into the sole bar, the tie along their feet, the guard iron
      plate(1.07, 1.19, 0.36, 1.03);
      plate(1.33, 1.43, 0.36, 1.03);
      for (const [x, d] of [[1.19, 1], [1.33, -1], [1.43, 1]] as const) panel(t, "frame", s, d > 0 ? [[x, 0.7], [x, 0.87], [x + 0.06, 0.87]] : [[x - 0.06, 0.87], [x, 0.87], [x, 0.7]], b - 0.002, 0.026);
      plate(1.04, 2.02, 0.34, 0.43, 0.02, "grey");
      plate(1.62, 1.7, 0.34, 1.03);
      plate(1.03, 1.14, 0.1, 0.5, -0.04);
      // the horn plate with the arch under which the spring shows, the long brace down to it
      plate(2.02, 2.12, 0.36, 1.03);
      plate(2.4, 2.6, 0.36, 1.03);
      plate(2.12, 2.4, 0.78, 1.03);
      panel(t, "grey", s, [[1.56, 0.87], [1.66, 0.87], [2.1, 0.43], [2.02, 0.38]], b + 0.036, 0.016);
      // behind the cylinder the plate runs on to the second axle
      plate(2.6, 7.3, 0.72, 1.03);
      plate(4.7, 5.55, 0.5, 0.72);
      panel(t, "frame", s, [[5.55, 0.5], [5.55, 0.72], [5.75, 0.72]], b, 0.03);
      plate(CARRIER - 0.26, CARRIER - 0.16, 0.3, 0.72);
      plate(CARRIER + 0.16, CARRIER + 0.26, 0.3, 0.72);
      plate(CARRIER - 0.26, CARRIER + 0.26, 0.27, 0.31, 0.01, "strap");
      panel(t, "frame", s, [[CARRIER + 0.26, 0.42], [CARRIER + 0.26, 0.72], [CARRIER + 0.56, 0.72]], b, 0.03);
      plate(7.2, 7.3, 0.36, 0.72);
      plate(7.02, 7.5, 0.34, 0.4, 0.02, "strap");
      plate(7.42, 7.52, 0.1, 1.03, -0.04);
      rivets(t, "strap", onSide(t, s, b + 0.001), [[2.07, 0.95], [2.07, 0.82], [2.5, 0.95], [2.5, 0.84], [2.5, 0.7], [2.5, 0.56], [1.13, 0.55], [1.13, 0.68], [5.0, 0.95], [5.4, 0.95], [5.0, 0.58], [5.4, 0.58], [6.9, 0.95], [6.9, 0.8]], [0, 0, s], 0.014, 0.01);
      // the driving box in its horns, its cover under the eccentrics; the spring over it
      t.sideBox("grey", s, DRIVER - 0.13, DRIVER + 0.15, ay - 0.15, ay + 0.17, b - 0.04, 0.95);
      t.sideBox("strap", s, 2.0, 2.52, 0.31, 0.37, a - 0.008, b + 0.03);
      spring(t, s, DRIVER, ay + 0.34, b + 0.01, 0.34);
      // the carrying box with its lid, its spring and the hangers
      t.sideBox("black", s, CARRIER - 0.155, CARRIER + 0.155, ay - 0.14, ay + 0.15, a - 0.01, 0.95);
      t.sideBox("grey", s, CARRIER - 0.1, CARRIER + 0.1, ay - 0.1, ay + 0.09, 0.95, 0.985);
      spring(t, s, CARRIER, ay + 0.28, b + 0.005, 0.44);
      for (const d of [-0.42, 0.42]) m.rod("strap", [t.X(CARRIER + d), ay + 0.24, s * 0.925], [t.X(CARRIER + d), 1.03, s * 0.925], 0.016, 5);
    }
    // stretchers between the frames
    for (const x of [1.1, 1.66, 2.9, 7.25]) t.box("frame", x, x + 0.04, 0.6, 1.03, -0.857, 0.857);
  });
  m.scope("under the floor", () => {
    // ash pan under the grate, the water tank between the axles, the steam pipes to the cylinders
    t.box("nook", 2.95, 3.45, 0.46, 1.03, -0.42, 0.42);
    t.box("black", 3.75, 5.2, 0.5, 1.03, -0.62, 0.62);
    for (const s of [-1, 1]) {
      t.sideBox("strap", s, 4.0, 4.04, 0.49, 1.03, 0.6, 0.635);
      t.sideBox("strap", s, 4.9, 4.94, 0.49, 1.03, 0.6, 0.635);
      pipe(t, "black", [[4.25, 1.02, s * 0.72], [4.25, 0.84, s * 0.76], [4.25, 0.76, s * 0.95]], 0.05, 7);
    }
  });
  m.scope("brakes", () => {
    for (const s of [-1, 1]) {
      // blocks ahead of both wheels on their hangers, the pull rod low along the frame
      for (const x of [DRIVER, CARRIER]) {
        const R = WHEEL / 2;
        const P = (r: number, d: number): Pt => { const a = Math.PI + (d * Math.PI) / 180; return [x + r * Math.cos(a), ay - 0.02 - r * Math.sin(a)]; };
        for (const [d0, d1] of [[-24, 0], [0, 24]] as const) panel(t, "strap", s, [P(R + 0.012, d0), P(R + 0.012, d1), P(R + 0.07, d1), P(R + 0.07, d0)], 0.8, 0.1);
        t.sideBox("black", s, x - R - 0.1, x - R - 0.06, ay - 0.06, 1.03, 0.73, 0.77);
      }
      m.rod("strap", [t.X(1.7), 0.235, s * 0.58], [t.X(5.52), 0.235, s * 0.58], 0.016, 5);
      for (const x of [1.68, 5.48]) m.rod("strap", [t.X(x), 0.22, s * 0.58], [t.X(x), 0.46, s * 0.72], 0.014, 4);
    }
    for (const x of [1.68, 5.48]) m.rod("strap", [t.X(x), 0.44, -0.79], [t.X(x), 0.44, 0.79], 0.022, 6);
    m.rod("strap", [t.X(3.6), 0.4, -0.84], [t.X(3.6), 0.4, 0.84], 0.03, 6);
  });
  m.scope("footboards", () => {
    for (const s of [-1, 1]) {
      // the two long boards of the van, the lower one broader, on iron hangers
      t.sideBox("wood", s, 4.44, LENGTH - 0.03, 0.855, 0.9, 1.1, 1.38);
      t.sideBox("wood", s, 4.64, LENGTH - 0.01, 0.435, 0.475, 1.14, 1.46);
      for (const x of [4.72, 5.92, 6.98, 7.78]) {
        t.sideBox("strap", s, x - 0.03, x + 0.03, 0.45, 0.99, 1.071, 1.095);
        t.sideBox("strap", s, x - 0.03, x + 0.03, 0.41, 0.435, 1.071, 1.44);
      }
      // the iron loop hanging at the rear corner, the front step
      pipe(t, "black", [[8.02, 0.86, s * 1.3], [8.02, 0.62, s * 1.32], [8.02, 0.48, s * 1.32]], 0.014, 4);
    }
  });
}

// --- the motion -----------------------------------------------------------------------------------

const CYL = { x0: 3.98, x1: 4.58, y: 0.5, r: 0.155 };
const CYL_Z = 1.125;
const CRANK = 0.2;
/** The link's middle hanging under its arm, half the distance between the eccentric rods' pins on it, the eccentrics' throw. */
const LINK = { x: 3.08, y: 0.53, hang: 0.3, half: 0.11, throw: 0.05 };
/** The valve spindle's height and its crosshead at mid stroke. */
const VALVE = { x: 3.6, y: 0.76 };

/** Cylinder with its chest, covers and cocks, the two guides in their bracket, the lifting arm of the link, on side s. */
function cylinders(m: MeshBuilder, s: number, c: { x0: number; x1: number; y: number; z: number; r: number }): void {
  const t = new Steam({}, LENGTH / 2, m);
  const z = s * CYL_Z;
  const { x0, x1, y, r } = CYL;
  lying(t, "paint", z, y, [[r + 0.022, x0], [r + 0.022, x0 + 0.045], [r, x0 + 0.05], [r, x1 - 0.05], [r + 0.022, x1 - 0.045], [r + 0.022, x1]], 16);
  for (const [x, e] of [[x0, 1], [x1, -1]] as const) {
    // cover bolts, the gland or the tail boss
    rivets(t, "steel", onEnd(t, e, x, 0.001), [0, 1, 2, 3, 4, 5, 6, 7].map((i): Pt => { const a = ((i + 0.5) * Math.PI) / 4; return [z + 0.145 * Math.cos(a), y + 0.145 * Math.sin(a)]; }), [e, 0, 0], 0.014, 0.014);
    lying(t, "strap", z, y, e > 0 ? [[0.045, x - 0.06], [0.07, x - 0.02], [0.07, x + 0.01]] : [[0.08, x - 0.01], [0.08, x + 0.02], [0.05, x + 0.035]], 10);
    m.rod("brass", [t.X(x + e * 0.08), y - r + 0.01, z], [t.X(x + e * 0.08), y - r - 0.07, z], 0.014, 5);
  }
  // the steam chest on top, its lid bolted, the spindle's gland
  t.sideBox("paint", s, x0 + 0.05, x1 - 0.05, y + 0.1, 0.845, 0.9, 1.2);
  t.sideBox("strap", s, x0 + 0.03, x1 - 0.03, 0.845, 0.865, 0.89, 1.06);
  rivets(t, "steel", onSide(t, s, 1.201), [[4.07, 0.8], [4.2, 0.8], [4.36, 0.8], [4.49, 0.8]], [0, 0, s], 0.014, 0.01);
  lying(t, "strap", s * 1.0, VALVE.y, [[0.035, x0 - 0.02], [0.045, x0 + 0.01], [0.045, x0 + 0.06]], 8);
  // guides over and under the crosshead, in a bracket open for the rod
  for (const dy of [-0.118, 0.118]) t.sideBox("rod", s, 3.17, x0 + 0.01, y + dy - 0.02, y + dy + 0.02, 1.085, 1.165);
  t.sideBox("grey", s, 3.13, 3.17, y + 0.098, 0.9, 1.085, 1.2);
  t.sideBox("grey", s, 3.13, 3.17, y - 0.138, y + 0.098, 1.172, 1.2);
  t.sideBox("grey", s, 3.13, 3.17, y - 0.138, y - 0.098, 1.085, 1.172);
  // the spindle's guide on the sole bar
  t.sideBox("strap", s, 3.78, 3.84, 0.72, 0.9, 0.96, 1.035);
  // the reversing shaft through the frame, its arm out to the link's hanger, the rod to the cab
  m.rod("strap", [t.X(2.74), 0.83, s * 0.84], [t.X(2.74), 0.83, s * 1.07], 0.035, 8);
  m.slab("grey", ([[2.72, 0.79], [2.72, 0.87], [LINK.x + 0.03, 0.85], [LINK.x + 0.03, 0.81]] as Pt[]).map(([u, v]): Vec3 => [t.X(u), v, s * 1.068]), [0, 0, -s * 0.014]);
  void c;
}

/** A flat rod on side s between two model points, its half depths at both, with an eye at each end. */
function flatRod(m: MeshBuilder, mt: string, s: number, a: readonly [number, number], b: readonly [number, number], ha: number, hb: number, ea: number, eb: number, z0: number, z1: number): void {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const [nx, ny] = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
  const P = (p: readonly [number, number], h: number): Vec3 => [p[0] + nx * h, p[1] + ny * h, s * z1];
  m.slab(mt, [P(a, -ha), P(b, -hb), P(b, hb), P(a, ha)], [0, 0, s * (z0 - z1)]);
  for (const [p, r] of [[a, ea], [b, eb]] as const) {
    if (r > 0) eye(m, mt, s, p, r, z0 - 0.002, z1 + 0.003);
  }
}

/** A disc on side s about a model point, closed on both faces. */
function eye(m: MeshBuilder, mt: string, s: number, p: readonly [number, number], r: number, z0: number, z1: number, n = 8): void {
  const ring = ngon(n, r, 0, p[0], p[1]);
  m.sweep(mt, "z", ring, Math.min(s * z0, s * z1), ring, Math.max(s * z0, s * z1));
}

/** The main rod and the crosshead between its two slippers. */
function rodShape(m: MeshBuilder, s: number, name: string, at: ReadonlyArray<readonly [number, number]>, z0: number, z1: number): void {
  if (name === "main-rod") {
    flatRod(m, "rod", s, at[0]!, at[1]!, 0.03, 0.042, 0.05, 0.075, z0, z1);
    // the strapped big end with its cotter
    const [a, b] = [at[0]!, at[1]!];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const [ux, uy] = [(a[0] - b[0]) / l, (a[1] - b[1]) / l];
    const P = (k: number, h: number): Vec3 => [b[0] + ux * k - uy * h, b[1] + uy * k + ux * h, s * (z1 + 0.006)];
    m.slab("steel", [P(0.02, -0.055), P(0.15, -0.05), P(0.15, 0.05), P(0.02, 0.055)], [0, 0, -s * (z1 - z0 + 0.012)]);
    return;
  }
  const [x, y] = at[0]!;
  const box = (mt: string, a: number, b: number, c: number, d: number, e: number, f: number) => m.slab(mt, [[x + a, y + c, s * f], [x + b, y + c, s * f], [x + b, y + d, s * f], [x + a, y + d, s * f]], [0, 0, s * (e - f)]);
  for (const k of [-1, 1]) box("strap", -0.09, 0.09, k > 0 ? 0.07 : -0.096, k > 0 ? 0.096 : -0.07, 1.085, 1.165);
  box("steel", 0.0, 0.075, -0.07, 0.07, 1.095, 1.155);
  box("steel", -0.05, 0.0, -0.045, 0.045, 1.085, 1.098);
  eye(m, "steel", s, [x, y], 0.03, 1.085, 1.168, 8);
}

/** Both wheels: ten spokes, a broad hub; the driving axle reaches out through its box to two eccentrics and a fly crank. */
function wheel(m: MeshBuilder, s: number, w: SteamWheel, X: number, ay: number, phi: number | null): void {
  const R = w.d / 2;
  const [z0, z1] = [s * 0.68, s * 0.815];
  const [za, zb] = [Math.min(z0, z1), Math.max(z0, z1)];
  const ri = R - 0.062;
  m.scope("tyre", () => m.tube("tyre", "z", X, ay, R, ri, za, zb, 20, -Math.PI / 2 + Math.PI / 20));
  m.scope("centre", () => {
    // the rim inside the tyre: its two faces and its inner side, what the tyre hides left out
    const at = (k: number, r: number, z: number): Vec3 => { const a = -Math.PI / 2 + Math.PI / 20 + (k * Math.PI) / 10; return [X + r * Math.cos(a), ay + r * Math.sin(a), z]; };
    for (let k = 0; k < 20; k++) {
      const quad = (r0: number, e0: number, r1: number, e1: number, n: Vec3) => m.facets("wheel", [at(k, r0, e0), at(k + 1, r0, e0), at(k + 1, r1, e1), at(k, r0, e0), at(k + 1, r1, e1), at(k, r1, e1)], n);
      const a = -Math.PI / 2 + Math.PI / 20 + ((k + 0.5) * Math.PI) / 10;
      quad(ri, zb - 0.012, ri - 0.035, zb - 0.012, [0, 0, 1]);
      quad(ri, za + 0.012, ri - 0.035, za + 0.012, [0, 0, -1]);
      quad(ri - 0.035, za + 0.012, ri - 0.035, zb - 0.012, [-Math.cos(a), -Math.sin(a), 0]);
    }
    const hub = ngon(12, 0.115, 0, X, ay);
    m.sweep("wheel", "z", hub, Math.min(s * 0.69, s * 0.835), hub, Math.max(s * 0.69, s * 0.835));
    for (let k = 0; k < 10; k++) {
      const a = ((k + 0.5) / 10) * Math.PI * 2;
      const [c, d] = [Math.cos(a), Math.sin(a)];
      const P = (r: number, h: number): Vec3 => [X + r * c - h * d, ay + r * d + h * c, s * 0.785];
      m.slab("wheel", [P(0.105, -0.036), P(ri - 0.03, -0.024), P(ri - 0.03, 0.024), P(0.105, 0.036)], [0, 0, -s * 0.06]);
    }
  });
  if (phi === null) {
    m.scope("journal", () => eye(m, "steel", s, [X, ay], 0.06, 0.83, 0.94, 8));
    return;
  }
  m.scope("eccentrics", () => {
    eye(m, "steel", s, [X, ay], 0.06, 0.83, 1.07, 10);
    for (const [k, a, b] of [[1, 0.968, 1.0], [-1, 1.006, 1.038]] as const) {
      const e = eccentric([X, ay], phi, k);
      eye(m, "steel", s, e, 0.118, a, b, 14);
    }
  });
  m.scope("fly crank", () => {
    const pin: [number, number] = [X + CRANK * Math.cos(phi), ay + CRANK * Math.sin(phi)];
    flatRod(m, "steel", s, [X, ay], pin, 0.085, 0.062, 0.1, 0.075, 1.048, 1.092);
    eye(m, "rod", s, pin, 0.04, 1.09, 1.172, 10);
  });
}

/** An eccentric's middle: k = 1 the fore gear's, -1 the back gear's, a little over a quarter turn either side of the crank. */
const eccentric = (axle: readonly [number, number], phi: number, k: number): [number, number] => [axle[0] + LINK.throw * Math.cos(phi + k * 1.85), axle[1] + LINK.throw * Math.sin(phi + k * 1.85)];

/**
 * The link motion outside the frames, as the photographs show it: two eccentric rods working the
 * ends of a link that hangs from the reversing arm, and from its block the rod to the valve
 * spindle. Solved at each crank angle from the rods' and the hanger's lengths.
 */
export function linkMotion(s: number, axle: readonly [number, number], phis: readonly number[]): MotionPiece[] {
  const X = (x: number) => LENGTH / 2 - x;
  const mid: [number, number] = [X(LINK.x), LINK.y];
  const top: [number, number] = [mid[0], mid[1] + LINK.hang];
  const rod = Math.hypot(mid[0] - axle[0], mid[1] + LINK.half - axle[1]);
  const die = 0.055;
  const valveRod = Math.hypot(X(VALVE.x) - mid[0], VALVE.y - mid[1] - die);
  const end = (q: readonly number[], k: number): [number, number] => [q[0]! - Math.sin(q[2]!) * k, q[1]! + Math.cos(q[2]!) * k];
  const poses: Array<{ fore: [number, number]; back: [number, number]; q: number[]; spindle: number }> = [];
  let q = [mid[0], mid[1], 0];
  for (const phi of phis) {
    const fore = eccentric(axle, phi, 1);
    const back = eccentric(axle, phi, -1);
    const f = (v: readonly number[]): number[] => {
      const [a, b] = [end(v, LINK.half), end(v, -LINK.half)];
      return [Math.hypot(a[0] - fore[0], a[1] - fore[1]) - rod, Math.hypot(b[0] - back[0], b[1] - back[1]) - rod, Math.hypot(v[0]! - top[0], v[1]! - top[1]) - LINK.hang];
    };
    for (let it = 0; it < 40; it++) {
      const g = f(q);
      if (Math.abs(g[0]!) + Math.abs(g[1]!) + Math.abs(g[2]!) < 1e-11) break;
      const h = 1e-6;
      const j = [0, 1, 2].map((c) => { const p = q.map((v, i) => (i === c ? v + h : v)); return f(p).map((v, i) => (v - g[i]!) / h); });
      const det = (a: readonly number[], b: readonly number[], c: readonly number[]) => a[0]! * (b[1]! * c[2]! - b[2]! * c[1]!) - b[0]! * (a[1]! * c[2]! - a[2]! * c[1]!) + c[0]! * (a[1]! * b[2]! - a[2]! * b[1]!);
      const d = det(j[0]!, j[1]!, j[2]!);
      q = [q[0]! - det(g, j[1]!, j[2]!) / d, q[1]! - det(j[0]!, g, j[2]!) / d, q[2]! - det(j[0]!, j[1]!, g) / d];
    }
    const b = end(q, die);
    poses.push({ fore, back, q, spindle: b[0] - Math.sqrt(valveRod * valveRod - (VALVE.y - b[1]) * (VALVE.y - b[1])) });
  }
  const angle = (a: readonly [number, number], b: readonly [number, number]) => Math.atan2(b[1] - a[1], b[0] - a[0]);
  // rods run rearward (-x): measured from that way the angles stay small
  const lean = (a: readonly [number, number], b: readonly [number, number]) => angle([-a[0], -a[1]], [-b[0], -b[1]]);
  const r = poses[0]!;
  const die0 = end(r.q, die);
  const out: MotionPiece[] = [];
  for (const [name, k, z0, z1] of [["fore", 1, 0.972, 0.996], ["back", -1, 1.01, 1.034]] as const) {
    const e = k > 0 ? r.fore : r.back;
    const p = end(r.q, k * LINK.half);
    out.push({
      name: `eccentric-rod-${name}`, at: poses.map((v) => (k > 0 ? v.fore : v.back)), turn: poses.map((v) => lean(k > 0 ? v.fore : v.back, end(v.q, k * LINK.half))),
      draw: (m) => {
        // the strap round its eccentric, a hoop in two halves, and the rod to the link
        const ring = (q0: number) => ngon(14, q0, 0, e[0], e[1]);
        const [a, b] = [Math.min(s * z0, s * z1), Math.max(s * z0, s * z1)];
        m.sweep("grey", "z", ring(0.15), a, ring(0.15), b);
        const l = Math.hypot(p[0] - e[0], p[1] - e[1]);
        const from: [number, number] = [e[0] + ((p[0] - e[0]) / l) * 0.13, e[1] + ((p[1] - e[1]) / l) * 0.13];
        flatRod(m, "rod", s, from, p, 0.036, 0.022, 0, 0.036, z0 + 0.002, z1 - 0.002);
      },
    });
  }
  out.push({
    name: "link", at: poses.map((v): [number, number] => [v.q[0]!, v.q[1]!]), turn: poses.map((v) => v.q[2]!),
    draw: (m) => {
      const P = (u: number, v: number): Vec3 => [r.q[0]! + u * Math.cos(r.q[2]!) - v * Math.sin(r.q[2]!), r.q[1]! + u * Math.sin(r.q[2]!) + v * Math.cos(r.q[2]!), s * 1.0075];
      for (const [a, b, d] of [[-0.17, 0, 0.01], [0, 0.17, 0.01]] as const) {
        const bow = (v: number) => d * (v / 0.17) ** 2;
        m.slab("steel", [P(bow(a) - 0.034, a), P(bow(a) + 0.034, a), P(bow(b) + 0.034, b), P(bow(b) - 0.034, b)], [0, 0, -s * 0.009]);
      }
      for (const k of [-LINK.half, LINK.half]) eye(m, "steel", s, [P(0, k)[0], P(0, k)[1]], 0.02, 0.968, 1.037, 8);
    },
  });
  out.push({
    name: "link-hanger", at: poses.map(() => top), turn: poses.map((v) => Math.atan2(v.q[0]! - top[0], top[1] - v.q[1]!)),
    draw: (m) => flatRod(m, "steel", s, top, [r.q[0]!, r.q[1]!], 0.016, 0.016, 0.028, 0.026, 1.071, 1.083),
  });
  out.push({
    name: "valve-rod", at: poses.map((v) => end(v.q, die)), turn: poses.map((v) => lean(end(v.q, die), [v.spindle, VALVE.y])),
    draw: (m) => flatRod(m, "rod", s, die0, [r.spindle, VALVE.y], 0.016, 0.016, 0.026, 0.024, 1.046, 1.06),
  });
  out.push({
    name: "valve-spindle", at: poses.map((v): [number, number] => [v.spindle, VALVE.y]),
    draw: (m) => {
      const a: Vec3 = [r.spindle, VALVE.y, s * 1.0];
      m.rod("rod", a, [X(4.1), VALVE.y, s * 1.0], 0.017, 7);
      eye(m, "steel", s, [r.spindle, VALVE.y], 0.032, 0.975, 1.045, 8);
    },
  });
  return out;
}

// --- plates ---------------------------------------------------------------------------------------

function numbers(t: Steam): void {
  const m = t.m;
  m.scope("numbers", () => {
    for (const s of [-1, 1]) {
      const [x, y, w, h] = [3.8, 1.43, 0.6, 0.19];
      const at = (off: number): Place => ([u, v]) => [t.X(x) + u, y + v, s * (Z + off)];
      const field = (g: number) => rounded(-w / 2 + g, w / 2 - g, -h / 2 + g, h / 2 - g, 0.02, 1);
      m.slab("plateFrame", field(0).map(at(0.014)), [0, 0, -s * 0.02]);
      sheet(t, "plate", at(0.018), field(0.014), [0, 0, s]);
      sideText(t, "plateText", s, M112_NUMBER, x, y - 0.05, 0.1, 0.045, 0.014, Z + 0.022, 0.013);
      // the state railways' shield over it
      const shield = (k: number): Pt[] => [[-0.085 * k, 0.09 * k], [-0.085 * k, -0.02 * k], [-0.05 * k, -0.075 * k], [0, -0.11 * k], [0.05 * k, -0.075 * k], [0.085 * k, -0.02 * k], [0.085 * k, 0.09 * k]];
      const on = (off: number): Place => ([u, v]) => [t.X(x) + u, 1.75 + v, s * (Z + off)];
      m.slab("plateFrame", shield(1).map(on(0.012)), [0, 0, -s * 0.018]);
      sheet(t, "plate", on(0.016), shield(0.82), [0, 0, s]);
      sheet(t, "plateText", on(0.019), [[-0.025, 0.04], [-0.032, -0.02], [0, -0.055], [0.032, -0.02], [0.025, 0.04], [0, 0.052]], [0, 0, s]);
    }
  });
}

export function csdM112Spec(): LocoSpec {
  return {
    title: "CSD M 112.0",
    palette: csdPalette("#26272b", {
      paintLight: { color: "#34363b", roughness: 0.5 },
      coach: { color: "#3d6a3a", roughness: 0.6 },
      coachDark: { color: "#376135", roughness: 0.62 },
      frameGreen: { color: "#2f5330", roughness: 0.55 },
      groove: { color: "#1e3420", roughness: 0.8 },
      backplate: { color: "#4a4d46", roughness: 0.7 },
      nook: { color: "#17181a", roughness: 0.9 },
      frame: { color: "#202124", roughness: 0.65 },
      wheel: { color: "#2b2c30", roughness: 0.55 },
      roof: { color: "#7a7c7e", roughness: 0.85 },
      roofEdge: { color: "#5f6163", roughness: 0.8 },
      ceiling: { color: "#8d8874", roughness: 0.85 },
      wood: { color: "#7d5638", roughness: 0.8 },
      copper: { color: "#9a5c3a", metallic: 0.4, roughness: 0.4 },
      handRed: { color: "#a8302a", roughness: 0.5 },
      letter: { color: "#e2dfd2", roughness: 0.5 },
      coalLump: { color: "#232427", metallic: 0.1, roughness: 0.6 },
      steel: { color: "#8b8f92", metallic: 0.35, roughness: 0.4 },
      rod: { color: "#a2a5a6", metallic: 0.4, roughness: 0.35 },
      lampTail: { color: "#8e1f1a", roughness: 0.25, lamp: { role: "tail", lit: "#ff3a24" } },
    }),
    heads: [0, LENGTH],
    beams: { front: false, rear: false },
    gear: {
      wheels: [{ x: DRIVER, d: WHEEL, spokes: 10 }, { x: CARRIER, d: WHEEL, spokes: 10 }],
      // at rest the left crank stands as the builder's view shows it, behind and below the axle
      engines: [{ coupled: [0], main: 0, cylinder: CYL, crank: CRANK, phase: 2.44 }],
      // the wheels stand inside the frames: the rods work a hand's breadth further out than the kit's
      planes: {
        tyre0: 0.68, tyre1: 0.815, spoke0: 0.725, spoke1: 0.785, hub1: 0.835, weight0: 0.73, weight1: 0.8, boss1: 1.092,
        coupling0: 1.1, coupling1: 1.15, main0: 1.1, main1: 1.15, crosshead0: 1.085, returnCrank0: 1.16, returnCrank1: 1.17,
        eccentric0: 0.97, eccentric1: 1.03, link0: 1.0, link1: 1.01, radius0: 1.046, radius1: 1.06, lever0: 1.17, lever1: 1.18, union0: 1.19, union1: 1.2,
      },
      ownWheel: wheel, noCounterweights: true, noBuriedFaces: true, ownCylinders: true, ownSlideBars: true, rodShape, moreMotion: linkMotion,
      cylinderZ: CYL_Z, reference: 0, wheelMaterial: "wheel", cylinderDressing: cylinders,
    },
    number: { text: M112_NUMBER },
    extras: (t) => {
      smokebox(t);
      chimney(t);
      boiler(t);
      tanks(t);
      cab(t);
      van(t);
      roof(t);
      below(t);
      beam(t, 1, BEAM, 0);
      beam(t, -1, REAR_BEAM, LENGTH);
      for (const s of [-1, 1]) {
        lamp(t, 1, 0.55, 1.36, s * 0.8, 1.13);
        lamp(t, -1, REAR_BEAM + 0.26, 1.36, s * 0.92, 1.13);
      }
      numbers(t);
    },
  };
}

/** The distant model's spec: the same volumes as plain prisms for the LOD adapter. */
export function csdM112LodSpec(): LocoSpec {
  const s = csdM112Spec();
  const top: Pt[] = [[ROOF.half, EAVE + 0.02], [ROOF.half * 0.45, CROWN]];
  return {
    ...s,
    number: undefined,
    beams: { y0: 0.86, y1: 1.14, length: [BEAM, LENGTH - REAR_BEAM], half: 1.16 },
    boiler: { x0: 0.67, x1: TANK.x1, y: BOILER.y, r: BOILER.r, smokebox: 0.5 },
    chimney: { x: CHIMNEY.x, top: CHIMNEY.top, r: 0.16 },
    domes: [{ x: DOME.x, top: DOME.top, r: DOME.r }],
    prisms: [
      { name: "frame", x0: BEAM, x1: REAR_BEAM, half: [[1.07, 0.87], [1.07, DECK]], mat: "frame" },
      // tanks and cab sides as one block at their mean height, the cab's front wall on it
      { name: "side tanks", x0: TANK.x0, x1: CAB.x1, half: [[Z, DECK], [Z, 2]] },
      { name: "cab front", x0: CAB.x0, x1: CAB.pillar, half: [[Z, 2], [Z, EAVE + 0.02]] },
      { name: "van body", x0: VAN.x0, x1: VAN.x1, half: [[Z, DECK], [Z, EAVE]], mat: "coach" },
      { name: "roof", x0: ROOF.x0, x1: ROOF.x1, half: top, mat: "roof" },
    ],
  };
}
