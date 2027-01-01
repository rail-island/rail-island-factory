// The body of the China Railways SY's engine (cnSy.ts): the bolted smokebox front with the lamp on its
// shelf and the number plate hung below it, the barrel under its pipes and valves, the two
// round-topped domes, the running board with its ladders and what stands on and hangs under it, the
// open bar frames, the firebox, the cab. Measures as in cnSyParts.ts; the right side, which no
// photograph of SY 1702 shows, follows SY 1599 and SY 368 (assets/cr-sy/SOURCES.md).

import { ngon } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { BEAM, COUPLED, END, OUT, RB, SHANGYOU, SY_NUMBER, annulus, disc, figures, frontEnd, hanzi, headlamp, onEnd, onSide, pipe, sideField, sidePlate, turned, visor } from "./cnSyParts.ts";
import { mirrored, type Pt, type Steam } from "./steamParts.ts";

type P3 = readonly [number, number, number];

export const BOILER = { y: 2.67, r: 0.88 };
export const SMOKE = { x0: 1.47, x1: 3.15, r: 0.895 };
/** The cab, standing on the running board; the round roof from the eaves. */
export const CAB = { x0: 10.84, x1: 12.68, foot: 1.88, eaves: 3.84 };
export const CAB_HALF: Pt[] = [[OUT, CAB.foot], [OUT, CAB.eaves], [1.36, 3.98], [1.06, 4.09], [0.6, 4.18], [0, 4.21]];
/** The roof sheet over it, run back over the vestibule to the tender. */
const ROOF: Pt[] = mirrored([[1.52, 3.845], [1.38, 3.995], [1.07, 4.107], [0.6, 4.197], [0, 4.227]]);
/** The two side windows (x0, x1, y0, y1). */
export const CAB_WINDOWS: ReadonlyArray<readonly [number, number, number, number]> = [[10.98, 11.7, 3.02, 3.64], [11.83, 12.52, 3.02, 3.64]];
export const CHIMNEY = { x: 2.58, top: 4.446, r: 0.3 };
/** The sand dome and the steam dome: source x, radius, the top. */
export const DOMES: ReadonlyArray<{ x: number; r: number; top: number }> = [{ x: 5.08, r: 0.37, top: 4.23 }, { x: 6.5, r: 0.5, top: 4.27 }];
/** The ladders from the beam up to the running board. */
const LADDER: readonly [Pt, Pt] = [[0.72, 1.1], [1.36, RB - 0.02]];

const skin = (a: number, off: number, r = BOILER.r): readonly [number, number] => [BOILER.y + (r + off) * Math.sin((a * Math.PI) / 180), (r + off) * Math.cos((a * Math.PI) / 180)];
/** A pipe over the barrel on side s, from xa at a degrees above the axis to xb at b degrees. */
function hoop(t: Steam, mt: string, s: number, xa: number, xb: number, a: number, b: number, off: number, r: number, k = 3): void {
  const pts = Array.from({ length: k + 1 }, (_, i): P3 => { const [y, z] = skin(a + ((b - a) * i) / k, off); return [xa + ((xb - xa) * i) / k, y, s * z]; });
  pipe(t, mt, pts, r, 4);
}
const cylZ = (t: Steam, mt: string, s: number, x: number, y: number, a: number, b: number, r: number, n = 8): void => t.cylZ(mt, x, y, Math.min(s * a, s * b), Math.max(s * a, s * b), r, n);

// --- the smokebox front ---

function smokeboxFront(t: Steam): void {
  const m = t.m;
  const { x0, x1, r } = SMOKE;
  const y = BOILER.y;
  m.scope("smokebox", () => {
    turned(t, "smokebox", [[x0, r], [x1, r]], 0, y, 28, [false, false]);
    turned(t, "smokebox", [[x1, r], [x1 + 0.02, BOILER.r]], 0, y, 28, [false, false]);
    // the saddle between the cylinders
    t.section("black", 1.95, 2.98, mirrored([[0.62, 0.7], [0.62, 1.5], [0.72, 1.8], [0.72, 2.18]]));
  });
  m.scope("smokebox front", () => {
    disc(t, "smokebox", x0, 0, y, r, 28, 1);
    // the row of bolts round the rim, a pyramid of four faces each
    const N = 24;
    for (let k = 0; k < N; k++) {
      const a = ((k + 0.5) * 2 * Math.PI) / N;
      const [z, h] = [Math.cos(a) * (r - 0.05), y + Math.sin(a) * (r - 0.05)];
      const w = 0.024;
      const P = (i: number): Vec3 => [t.X(x0), h + (i === 0 ? w : i === 2 ? -w : 0), z + (i === 1 ? w : i === 3 ? -w : 0)];
      for (const [i, j, ny, nz] of [[0, 1, 1, 1], [1, 2, -1, 1], [2, 3, -1, -1], [3, 0, 1, -1]] as const) m.facets("seam", [[t.X(x0 - 0.026), h, z], P(i), P(j)], [1, ny, nz]);
    }
    // the dished ring, the round door in it, the twelve dogs
    turned(t, "door", [[x0 - 0.002, 0.57], [x0 - 0.05, 0.53], [x0 - 0.07, 0.48]], 0, y, 20, [false, false]);
    annulus(t, "door", x0 - 0.07, 0, y, 0.48, 0.4, 20, 1);
    turned(t, "smokebox", [[x0 - 0.065, 0.42], [x0 - 0.1, 0.42], [x0 - 0.135, 0.32], [x0 - 0.145, 0.12]], 0, y, 16, [false, true]);
    for (let k = 0; k < 12; k++) {
      const a = ((k + 0.5) * Math.PI) / 6;
      const Q = (x: number, q: number): Vec3 => [t.X(x), y + q * Math.sin(a), q * Math.cos(a)];
      m.rod("seam", Q(x0 - 0.06, 0.48), Q(x0 - 0.13, 0.4), 0.03, 4, false);
    }
    // the door's two straps and their pin, on the left
    for (const dy of [0.17, -0.19]) {
      t.box("fitting", x0 - 0.18, x0 - 0.1, y + dy - 0.032, y + dy + 0.032, -0.5, -0.16);
      t.cylY("fitting", x0 - 0.13, -0.48, y + dy - 0.08, y + dy + 0.08, 0.045, 6);
    }
    // the lugs the whole front swings on: two stacks at the left edge
    for (const h of [3.17, 2.3]) {
      const zi = -Math.sqrt(r * r - (h - y) * (h - y));
      for (const k of [-0.085, 0.045]) m.slab("fitting", ([[x0 - 0.1, zi + 0.16], [x0 - 0.1, zi - 0.03], [x0 - 0.03, zi - 0.14], [x0 + 0.16, zi - 0.14], [x0 + 0.24, zi + 0.02], [x0 - 0.01, zi + 0.16]] as const).map(([x, z]): Vec3 => [t.X(x), h + k + 0.04, z]), [0, -0.045, 0]);
      t.cylY("seam", x0 - 0.01, zi - 0.07, h - 0.13, h + 0.13, 0.045, 7);
      t.box("black", x0 + 0.06, x0 + 0.14, h - 0.07, h + 0.07, zi - 0.1, zi + 0.05);
    }
    // the yellow rail curving under the door
    const arc = Array.from({ length: 9 }, (_, i): P3 => { const a = Math.PI * (1.2 + 0.075 * i); return [x0 - 0.13, y + 0.06 + 0.83 * Math.sin(a), 0.72 * Math.cos(a)]; });
    pipe(t, "yellow", [[x0 + 0.01, arc[0]![1], arc[0]![2]], ...arc, [x0 + 0.01, arc[8]![1], arc[8]![2]]], 0.022, 4);
  });
  m.scope("lamp bracket", () => {
    // the shelf on the smokebox's crown with its gusset; the empty one for the second lamp on the door
    t.box("black", 0.9, 1.56, 3.345, 3.375, -0.24, 0.24);
    for (const z of [-0.15, 0.15]) m.slab("black", [[t.X(0.94), 3.345, z + 0.012], [t.X(1.5), 3.345, z + 0.012], [t.X(1.5), 3.04, z + 0.012]], [0, 0, -0.024]);
    t.box("black", 1.02, 1.4, 3.375, 3.43, -0.13, 0.13);
    t.box("fitting", 0.77, x0 - 0.13, 2.68, 2.705, -0.18, 0.18);
    m.slab("fitting", [[t.X(0.82), 2.68, 0.012], [t.X(1.36), 2.68, 0.012], [t.X(1.36), 2.5, 0.012]], [0, 0, -0.024]);
    pipe(t, "seam", [[1.38, 3.56, 0.1], [1.5, 3.66, 0.2], [1.75, 3.56, 0.32]], 0.02, 4);
  });
  headlamp(t, 1, 0.85, 3.615, 0.205, 0.6);
  visor(t, 0.89, 3.615, 0.236, 0.38);
  m.scope("number plate", () => {
    // white-edged, hung from the shelf's lip clear below the lamp, as SY 1599 carries its own
    t.box("plateText", 0.9, 0.918, 3.06, 3.285, -0.29, 0.29);
    t.box("plate", 0.893, 0.908, 3.075, 3.27, -0.275, 0.275);
    onEnd(t, "plateText", 1, 0.888, 3.1725, figures(SY_NUMBER, 0, 0.14));
    for (const z of [-0.1, 0.1]) t.box("black", 0.921, 0.96, 3.2, 3.346, z - 0.02, z + 0.02);
  });
}

// --- boiler, chimney, domes and what stands on them ---

/** A dome: the flared foot sunk in the barrel, the upright side, the round crown. */
function dome(t: Steam, d: { x: number; r: number; top: number }, rise: number): void {
  const n = 14;
  const ring = (r: number) => ngon(n, r, Math.PI / n, t.X(d.x), 0);
  const y0 = d.top - rise;
  const st: Pt[] = [[d.r * 1.16, BOILER.y + Math.sqrt(BOILER.r ** 2 - (d.r * 0.9) ** 2) - 0.06], [d.r * 1.01, BOILER.y + BOILER.r + 0.02], [d.r, y0]];
  for (let i = 1; i <= 3; i++) { const a = (i * Math.PI) / 6.9; st.push([d.r * Math.cos(a), y0 + (rise * Math.sin(a)) / Math.sin((3 * Math.PI) / 6.9)]); }
  for (let i = 0; i + 1 < st.length; i++) t.m.loft("paint", ring(st[i]![0]), st[i]![1], ring(st[i + 1]![0]), st[i + 1]![1], i + 2 === st.length);
}

function boiler(t: Steam): void {
  const m = t.m;
  const { y, r } = BOILER;
  const top = y + r;
  m.scope("barrel", () => turned(t, "paint", [[SMOKE.x1 + 0.02, r], [CAB.x0 + 0.01, r]], 0, y, 28, [false, false]));
  m.scope("boiler bands", () => {
    for (const x of [3.35, 4.3, 6.05, 7.6]) turned(t, "seam", [[x - 0.03, r + 0.01], [x + 0.03, r + 0.01]], 0, y, 28, [false, false]);
  });
  m.scope("chimney", () => {
    const { x, top: h } = CHIMNEY;
    m.emit("smoke", [t.X(x), h, 0], 0.28);
    const ring = (q: number) => ngon(16, q, 0, t.X(x), 0);
    for (const [a, ya, b, yb] of [[0.42, top - 0.12, 0.3, top + 0.01], [0.3, top + 0.01, 0.268, top + 0.08], [0.268, top + 0.08, 0.305, h - 0.06], [0.33, h - 0.065, 0.33, h - 0.005]] as const) m.loft("smokebox", ring(a), ya, ring(b), yb, yb > h - 0.01);
    m.loft("smokebox", ring(0.305), h - 0.066, ring(0.33), h - 0.065, false);
    t.cylY("dark", x, 0, h - 0.02, h, 0.28, 16);
    // the thin exhaust pipe close behind it
    pipe(t, "fitting", [[3.02, top - 0.03, -0.05], [3.02, 4.0, -0.05], [2.97, 4.14, -0.05]], 0.05, 7);
  });
  m.scope("domes", () => {
    dome(t, DOMES[0]!, 0.36);
    dome(t, DOMES[1]!, 0.2);
    // the steam dome's lid with its handle
    t.cylY("fitting", DOMES[1]!.x, 0, DOMES[1]!.top - 0.02, DOMES[1]!.top + 0.015, 0.16, 10);
    for (const z of [-0.07, 0.07]) t.box("seam", DOMES[1]!.x - 0.012, DOMES[1]!.x + 0.012, DOMES[1]!.top + 0.01, DOMES[1]!.top + 0.07, z - 0.012, z + 0.012);
    t.box("seam", DOMES[1]!.x - 0.014, DOMES[1]!.x + 0.014, DOMES[1]!.top + 0.065, DOMES[1]!.top + 0.09, -0.085, 0.085);
  });
  m.scope("sand dome shields", () => {
    for (const s of [-1, 1]) {
      // the plate leaning out at each flank of the sand dome over the sanding valves
      m.slab("fitting", [[t.X(4.68), 3.88, s * 0.24], [t.X(5.42), 3.88, s * 0.3], [t.X(5.42), 3.7, s * 0.58], [t.X(4.72), 3.7, s * 0.54]], [0, -0.025, 0]);
      t.sideBox("fitting", s, 4.84, 5.3, 3.56, 3.7, 0.3, 0.46);
      // the sand pipes slanting down the barrel
      hoop(t, "pipe", s, 4.85, 3.98, 60, -25, 0.045, 0.027);
      hoop(t, "pipe", s, 5.1, 5.62, 60, -25, 0.045, 0.027);
      hoop(t, "pipe", s, 5.3, 7.1, 60, -25, 0.045, 0.027);
    }
  });
  m.scope("boiler handrails", () => {
    for (const s of [-1, 1]) {
      // up from the beam, sloping back over the smokebox's shoulder, along the boiler to the firebox
      const [h, z] = skin(28, 0.1);
      pipe(t, "white", [[0.74, BEAM.y1 - 0.02, s * 1.0], [0.72, 2.44, s * 1.02], [0.8, 2.54, s * 1.02], [1.4, 3.03, s * 1.02], [1.52, 3.07, s * 0.99], [1.9, h, s * z], [10.1, h, s * z]], 0.024, 4);
      const [hi, zi] = skin(28, -0.02);
      for (const x of [2.05, 3.5, 5.0, 6.6, 8.2, 9.8]) { pipe(t, "fitting", [[x, hi, s * zi], [x, h, s * (z + 0.02)]], 0.022, 4); }
    }
  });
  m.scope("works plate", () => {
    // the winged red plate on the smokebox's flanks
    const a = Math.asin((2.95 - y) / SMOKE.r);
    for (const s of [-1, 1]) {
      const P = (u: number, v: number, d: number): Vec3 => [t.X(2.48) + s * u, 2.95 + v * Math.cos(a), s * (SMOKE.r * Math.cos(a) + d - v * Math.sin(a))];
      const field = (mt: string, o: readonly Pt[], d: number): void => { const q: Vec3[] = []; for (let k = 1; k + 1 < o.length; k++) for (const p of [o[0]!, o[k]!, o[k + 1]!]) q.push(P(p[0], p[1], d)); m.facets(mt, q, [0, 0.3, s]); };
      for (const e of [-1, 1]) for (const [v, w] of [[0.075, 0.27], [0.025, 0.245], [-0.025, 0.22]] as const) field("yellow", [[e * 0.14, v - 0.018], [e * w, v - 0.014], [e * w, v + 0.018], [e * 0.14, v + 0.018]], 0.03);
      field("yellow", ngon(12, 1, 0, 0, 0).map(([u, v]): Pt => [u * 0.17, v * 0.125]), 0.034);
      field("plate", ngon(12, 1, 0, 0, 0).map(([u, v]): Pt => [u * 0.158, v * 0.113]), 0.038);
      field("yellow", [[-0.1, -0.018], [0.1, -0.018], [0.1, 0.018], [-0.1, 0.018]], 0.042);
      field("yellow", ngon(6, 0.045, 0, 0, 0.13) as Pt[], 0.04);
      // the washout valve behind it
      cylZ(t, "fitting", s, 2.93, 2.66, SMOKE.r - 0.03, SMOKE.r + 0.07, 0.055, 7);
      cylZ(t, "red", s, 2.93, 2.66, SMOKE.r + 0.07, SMOKE.r + 0.1, 0.035, 6);
    }
  });
  m.scope("valves and pipework", () => {
    for (const s of [-1, 1]) {
      // the long pipe from the smokebox's crown along the shoulder, dropping down the firebox's flank
      const [h, z] = skin(44, 0.07), [h1, z1] = skin(2, 0.07);
      pipe(t, "pipe", [[3.75, top + 0.06, s * 0.14], [4.15, top + 0.02, s * 0.3], [4.6, h, s * z], [7.9, h, s * z], [8.25, h - 0.22, s * (z + 0.13)], [8.7, h1 + 0.36, s * (z1 - 0.06)], [9.9, h1 + 0.34, s * (z1 - 0.05)]], 0.042, 4);
      for (const x of [5.6, 7.6]) t.cylX("fitting", x - 0.07, x + 0.07, s * z, h, 0.066, 6);
      // the clack and the feed pipe down the barrel's front course
      hoop(t, "pipe", s, 3.55, 3.5, 70, -30, 0.06, 0.036, 4);
      t.cylX("fitting", 3.44, 3.68, s * skin(70, 0.07)[1], skin(70, 0.07)[0], 0.075, 6);
      hoop(t, "pipe", s, 7.28, 7.7, 48, -32, 0.06, 0.034);
      // the lower conduits over the running board
      pipe(t, "pipe", [[7.2, 2.3, s * 0.99], [8.3, 2.34, s * 0.99], [CAB.x0, 2.34, s * 1.02]], 0.022, 4);
      pipe(t, "pipe", [[3.95, 2.52, s * 0.95], [5.9, 2.5, s * 0.97], [7.4, 2.5, s * 0.97]], 0.022, 4);
      // the upright pipes before the cab, bent back at their heads
      for (const [x, yt] of [[10.2, 3.5], [10.34, 3.34], [10.48, 3.18]] as const) {
        const q = Math.sqrt(Math.max(0, (r + 0.05) ** 2 - (yt - y) ** 2));
        pipe(t, "pipe", [[x + 0.4, yt + 0.02, s * (q - 0.04)], [x + 0.06, yt, s * q], [x, 2.7, s * 0.95], [x, RB, s * 0.98]], 0.028, 4);
      }
      // washout plugs on the firebox's shoulder and flank, bright rims
      for (const [x, a] of [[8.9, 34], [9.7, 34], [9.0, 4], [9.85, 4]] as const) {
        const [q, w] = skin(a, 0);
        cylZ(t, "fitting", s, x, q, w - 0.05, w + 0.05, 0.055, 6);
      }
    }
  });
  m.scope("safety valves", () => {
    // the whistle, the pair of valves, the manhole's lid
    t.cylY("fitting", 8.35, -0.1, top - 0.04, top + 0.14, 0.05, 6);
    for (const x of [8.88, 9.2]) {
      t.cylY("fitting", x, 0, top - 0.03, top + 0.16, 0.1, 8);
      t.cylY("fitting", x, 0, top + 0.16, top + 0.36, 0.07, 8);
      t.cylY("steel", x, 0, top + 0.36, top + 0.57, 0.035, 6);
    }
    t.cylY("fitting", 7.75, 0, top - 0.04, top + 0.06, 0.22, 10);
  });
  m.scope("turbo generator", () => {
    turned(t, "fitting", [[9.5, 0.09], [9.56, 0.17], [9.82, 0.17], [9.88, 0.11], [10.12, 0.11], [10.16, 0.06]], -0.2, top + 0.26, 7);
    t.box("black", 9.56, 10.12, top - 0.1, top + 0.14, -0.32, -0.08);
    t.cylY("pipe", 9.7, -0.2, top + 0.4, top + 0.52, 0.045, 6);
  });
  m.scope("turret hood", () => {
    t.section("roof", 10.3, CAB.x0 + 0.02, mirrored([[0.62, 3.2], [0.62, 3.8], [0.48, 3.96], [0.24, 4.02]]));
    for (const s of [-1, 1]) pipe(t, "pipe", [[9.95, top + 0.03, s * 0.36], [10.1, 3.9, s * 0.52], [10.32, 3.9, s * 0.56]], 0.036, 5);
  });
}

// --- the front end ---

function front(t: Steam): void {
  const m = t.m;
  smokeboxFront(t);
  m.scope("front deck", () => {
    t.box("black", BEAM.x + 0.165, 1.93, 1.06, 1.095, -1.1, 1.1);
    // the cross reservoir on it under the smokebox with its drain pot
    t.cylZ("sheet", 1.46, 1.37, -0.58, 0.58, 0.2, 12);
    t.cylY("fitting", 1.14, 0, 1.1, 1.38, 0.17, 10);
    t.cylY("seam", 1.14, 0, 1.38, 1.43, 0.11, 8);
    for (const z of [-0.45, 0.45]) t.box("black", 1.38, 1.54, 1.1, 1.2, z - 0.04, z + 0.04);
    // the braces from the deck up to the smokebox
    for (const s of [-1, 1]) pipe(t, "black", [[0.86, 1.1, s * 0.66], [1.62, 1.98, s * 0.6]], 0.045, 4);
  });
  m.scope("front ladders", () => {
    const [[xa, ya], [xb, yb]] = LADDER;
    const at = (k: number): Pt => [xa + k * (xb - xa), ya + k * (yb - ya)];
    const w = 0.15;
    for (const s of [-1, 1]) {
      for (const [mt, z0, z1] of [["black", 0.96, 0.985], ["white", 1.315, 1.345]] as const) {
        sidePlate(t, mt, s, [[xa, ya], [xa + w, ya], [xb + w, yb], [xb, yb]], z0, z1);
        // its three round holes, the dark showing through
        for (const k of [0.2, 0.5, 0.8]) {
          const [x, y] = at(k);
          const o = ngon(8, 0.042, 0, x + w / 2, y) as Pt[];
          sideField(t, "dark", s, o, z1 + 0.003);
          if (mt === "white") sideField(t, "dark", -s, o, 0.003 - z0);
        }
      }
      for (const k of [0.33, 0.67]) { const [x, y] = at(k); t.sideBox("fitting", s, x - 0.02, x + w + 0.03, y - 0.015, y + 0.015, 0.987, 1.313); }
    }
  });
  frontEnd(t);
}

// --- the running board, what stands on it and hangs under it ---

function board(t: Steam): void {
  const m = t.m;
  m.scope("running board", () => {
    for (const s of [-1, 1]) {
      t.sideBox("black", s, 1.38, CAB.x0 + 0.02, RB - 0.05, RB, 0.55, OUT - 0.03);
      t.sideBox("white", s, 1.5, CAB.x0 - 0.004, RB - 0.085, RB + 0.006, OUT - 0.04, OUT);
      t.sideBox("white", s, CAB.x0 - 0.004, CAB.x1 + 0.02, RB - 0.085, CAB.foot - 0.002, OUT - 0.04, OUT + 0.006);
      // the two pipes under its edge in their clips, curving out past the cylinder
      pipe(t, "pipe", [[1.5, 1.28, s * 0.94], [1.95, 1.66, s * 1.3], [2.5, 1.78, s * 1.44], [10.9, 1.78, s * 1.44]], 0.022, 4);
      pipe(t, "pipe", [[2.1, 1.74, s * 1.2], [2.7, 1.85, s * 1.4], [9.6, 1.85, s * 1.4]], 0.018, 4);
      for (const x of [3.1, 4.6, 6.4, 8.3]) t.sideBox("fitting", s, x, x + 0.05, 1.74, RB - 0.05, 1.4, 1.47);
    }
  });
  m.scope("air compressor", () => {
    // on the left the valve stand, the long box of the lubricator, the feed heater's two drums
    t.box("fitting", 3.5, 3.84, RB, 2.16, -1.34, -1.04);
    for (const x of [3.55, 3.76]) t.cylY("fitting", x, -1.18, 2.16, 2.3, 0.06, 7);
    t.cylZ("red", 3.66, 2.1, -1.38, -1.33, 0.05, 6);
    pipe(t, "pipe", [[3.84, 2.1, -1.2], [4.2, 2.08, -1.2]], 0.03, 5);
    t.box("sheet", 4.28, 5.22, RB, 2.26, -1.3, -0.98);
    t.box("seam", 4.26, 5.24, 2.255, 2.28, -1.32, -0.96);
    turned(t, "sheet", [[5.42, 0.1], [5.47, 0.19], [6.28, 0.19], [6.33, 0.1]], -1.14, 2.17, 10);
    turned(t, "fitting", [[6.42, 0.1], [6.46, 0.16], [7.0, 0.16], [7.05, 0.08]], -1.16, 2.17, 9);
    for (const x of [5.6, 6.1, 6.6]) t.box("black", x, x + 0.08, RB, 2.05, -1.26, -1.02);
    t.cylY("fitting", 6.36, -1.14, RB, 2.42, 0.09, 8);
    t.cylY("fitting", 6.74, -1.16, 2.3, 2.44, 0.06, 7);
    pipe(t, "pipe", [[6.36, 2.4, -1.14], [6.6, 2.52, -1.06], [7.1, 2.52, -1.0]], 0.035, 5);
  });
  m.scope("air pumps", () => {
    // on the right the two upright pumps between the domes, finned low pressure cylinders below
    for (const [x, r] of [[6.55, 0.17], [6.98, 0.15]] as const) {
      t.cylY("black", x, 1.24, RB - 0.34, 2.7, r * 0.82, 9);
      for (const [a, b] of [[1.62, 1.7], [1.96, 2.04], [2.14, 2.22], [2.4, 2.48], [2.64, 2.72]] as const) t.cylY("fitting", x, 1.24, a, b, r, 9);
      t.cylY("fitting", x, 1.24, 2.71, 2.86, r * 0.5, 8);
    }
    pipe(t, "pipe", [[6.55, 2.8, 1.24], [6.3, 2.84, 1.12], [6.0, 2.96, 0.98]], 0.036, 5);
    pipe(t, "pipe", [[6.98, 2.78, 1.24], [7.4, 2.74, 1.1], [7.8, 2.6, 1.0]], 0.036, 5);
    t.box("fitting", 4.3, 4.85, RB, 2.2, 1.0, 1.34);
    t.box("black", 4.36, 4.78, 2.2, 2.32, 1.04, 1.28);
    for (const x of [4.44, 4.68]) t.cylZ("seam", x, 2.12, 1.33, 1.4, 0.07, 8);
  });
}

function below(t: Steam): void {
  const m = t.m;
  m.scope("bar frames", () => {
    // open frames: the top and bottom rails with a pedestal each side of every driving box, daylight between
    for (const s of [-1, 1]) {
      t.sideBox("frame", s, 0.78, 10.2, 1.2, 1.36, 0.5, 0.61);
      t.sideBox("frame", s, 3.1, 9.0, 0.36, 0.46, 0.5, 0.6);
      for (const x of COUPLED) {
        for (const e of [-1, 1]) t.sideBox("frame", s, x + e * 0.24 - 0.06, x + e * 0.24 + 0.06, 0.44, 1.22, 0.5, 0.6);
      }
    }
    // the cross stays, the waist sheets up to the barrel
    for (const x of [3.3, 4.48, 5.96, 7.43, 8.8]) t.box("frame", x - 0.07, x + 0.06, 0.5, 1.36, -0.52, 0.52);
    for (const x of [4.5, 5.96, 7.43]) t.box("black", x - 0.02, x + 0.02, 1.34, 2.0, -0.59, 0.59);
    t.box("frame", 0.72, 1.96, 0.94, 1.05, -0.6, 0.6);
  });
  for (const s of [-1, 1]) {
    m.scope("steam pipes", () => {
      // the thick pipe out of the smokebox, leaning down and out through the board to the valve chest
      const st: ReadonlyArray<readonly [number, number, number, number]> = [[2.56, 1.52, 1.16, 0.16], [2.54, 1.94, 1.1, 0.17], [2.51, 2.3, 0.94, 0.135], [2.49, 2.52, 0.78, 0.11]];
      for (let i = 0; i + 1 < st.length; i++) {
        const [a, b] = [st[i]!, st[i + 1]!];
        m.loft("door", ngon(10, a[3], 0, t.X(a[0]), s * a[2]), a[1], ngon(10, b[3], 0, t.X(b[0]), s * b[2]), b[1], false);
      }
      t.sideBox("fitting", s, 2.28, 2.8, RB, RB + 0.025, 0.86, 1.34);
    });
    m.scope("air reservoirs", () => {
      turned(t, "sheet", [[5.12, 0.1], [5.18, 0.19], [7.96, 0.19], [8.02, 0.1]], s * 1.2, 1.61, 10);
      for (const x of [5.6, 7.5]) t.sideBox("fitting", s, x, x + 0.05, 1.42, RB - 0.04, 1.17, 1.4);
    });
    m.scope("reversing rods", () => {
      // the thin red shafts under the board
      pipe(t, "red", [[3.3, 1.66, s * 1.43], [4.84, 1.66, s * 1.43]], 0.018, 4);
      for (const x of [3.3, 4.84]) t.sideBox("red", s, x - 0.05, x + 0.05, 1.63, 1.69, 1.41, 1.45);
      pipe(t, "red", [[8.72, 1.38, s * 1.42], [8.78, 1.64, s * 1.42], [11.4, 1.6, s * 1.42]], 0.022, 4);
      t.sideBox("red", s, 11.36, 11.42, 1.56, 1.72, 1.4, 1.44);
    });
    m.scope("firebox pipes", () => {
      // the injector under the cab, its pipes along the ash pan down to the truck, the hose to the tender
      pipe(t, "pipe", [[9.3, 1.72, s * 1.26], [10.2, 1.6, s * 1.3], [11.5, 1.3, s * 1.32], [11.72, 1.16, s * 1.3], [11.74, 0.56, s * 1.24]], 0.032, 4);
      pipe(t, "pipe", [[10.1, 1.74, s * 1.36], [11.4, 1.62, s * 1.38], [12.3, 1.16, s * 1.34], [12.62, 0.82, s * 1.2], [12.95, 0.72, s * 0.9]], 0.04, 4);
      turned(t, "fitting", [[11.5, 0.07], [11.56, 0.12], [12.1, 0.12], [12.3, 0.07]], s * 1.24, 1.58, 8);
      t.cylY("fitting", 11.82, s * 1.24, 1.62, 1.84, 0.07, 7);
      cylZ(t, "red", s, 11.82, 1.7, 1.3, 1.36, 0.04, 6);
      // the ash pan's hinged shutter along its foot, the grate shaker's lugs
      m.slab("sheet", [[t.X(8.96), 1.36, s * 1.0], [t.X(10.3), 1.5, s * 1.0], [t.X(10.3), 1.32, s * 1.2], [t.X(8.96), 1.18, s * 1.2]], [0, -0.03, 0]);
      for (const [x, y] of [[9.06, 0.86], [9.06, 0.5], [9.5, 0.78], [9.5, 0.54]] as const) { if (y > 0.7) t.sideBox("black", s, x - 0.06, x + 0.06, y - 0.5, y + 0.14, 0.86, 1.02); sideField(t, "red", s, ngon(6, 0.045, 0, x, y) as Pt[], 1.025); }
    });
  }
  m.scope("firebox", () => {
    // the wide box's mud ring from behind the last drivers, its foot rising to the rear over the truck
    const o: Pt[] = [[8.94, RB - 0.02], [8.94, 1.5], [9.14, 1.3], [10.9, 1.5], [12.5, 1.66], [12.5, RB - 0.02]];
    m.slab("sheet", o.map(([x, y]): Vec3 => [t.X(x), y, 1.02]), [0, 0, -2.04]);
    for (const s of [-1, 1]) sidePlate(t, "paint", s, [[8.96, RB - 0.04], [CAB.x0 + 0.01, RB - 0.04], [CAB.x0 + 0.01, BOILER.y + 0.05], [9.1, BOILER.y + 0.05]], 0.76, 0.91);
    // the ash pan's hopper ahead of the trailing wheels
    m.slab("black", [[t.X(8.98), 1.48, 0.78], [t.X(9.12), 0.72, 0.78], [t.X(10.2), 0.72, 0.78], [t.X(10.34), 1.48, 0.78]], [0, 0, -1.56]);
  });
  m.scope("rear frame", () => {
    t.box("frame", 10.18, 12.7, 1.02, 1.24, -0.62, 0.62);
    t.box("frame", 12.1, 12.8, 1.0, 1.68, -1.0, 1.0);
    t.box("black", 12.2, 12.74, 0.66, 1.02, -0.86, 0.86);
    t.box("frame", 12.66, END - 0.008, 0.82, 0.98, -0.15, 0.15);
  });
}

// --- the cab ---

/** A (z, y) fan at x facing e. */
function endField(t: Steam, mt: string, x: number, o: readonly Pt[], e: number): void {
  t.m.facets(mt, o.slice(1, -1).flatMap((p, i): Vec3[] => [o[0]!, p, o[i + 2]!].map(([a, b]): Vec3 => [t.X(x), b, a])), [e, 0, 0]);
}

function cab(t: Steam): void {
  const m = t.m;
  const z = OUT;
  m.scope("cab windows", () => {
    for (const s of [-1, 1]) {
      const pane = (x0: number, x1: number, y0: number, y1: number, d: number, at: number, mt: string): void => { const c = 0.07; sideField(t, mt, s, [[x0 - d + c, y0 - d], [x1 + d - c, y0 - d], [x1 + d, y0 - d + c], [x1 + d, y1 + d - c], [x1 + d - c, y1 + d], [x0 - d + c, y1 + d], [x0 - d, y1 + d - c], [x0 - d, y0 - d + c]], at); };
      CAB_WINDOWS.forEach(([x0, x1, y0, y1], i) => {
        pane(x0, x1, y0, y1, 0.035, z + 0.006, i ? "yellow" : "seam");
        pane(x0, x1, y0, y1, 0, z + 0.011, "glass");
      });
      // the sliding sashes' meeting bar, the sloping ledge below, the flap over the rear one
      t.sideBox("fitting", s, 11.735, 11.785, 2.97, 3.69, z - 0.01, z + 0.035);
      m.slab("sheet", [[t.X(10.9), 2.95, s * (z - 0.01)], [t.X(12.62), 2.95, s * (z - 0.01)], [t.X(12.62), 2.86, s * (z + 0.1)], [t.X(10.9), 2.86, s * (z + 0.1)]], [0, -0.025, 0]);
      m.slab("roof", [[t.X(11.62), 3.84, s * (z - 0.01)], [t.X(12.72), 3.84, s * (z - 0.01)], [t.X(12.72), 3.66, s * (z + 0.145)], [t.X(11.62), 3.66, s * (z + 0.145)]], [0, -0.022, 0]);
      t.sideBox("fitting", s, CAB.x0 - 0.02, CAB.x1 + 0.3, 3.84, 3.87, z - 0.04, z + 0.05);
      // the red bracket for the crew's board, the sheet joints
      t.sideBox("red", s, 12.1, 12.24, 2.66, 2.69, z - 0.004, z + 0.03);
      for (const x of [11.0, 12.6]) sideField(t, "seam", s, [[x, CAB.foot + 0.04], [x + 0.014, CAB.foot + 0.04], [x + 0.014, 2.84], [x, 2.84]], z + 0.005);
      // the front pane outboard of the boiler
      const [q0, q1, h0, h1] = [0.98, 1.36, 3.06, 3.62];
      endField(t, "seam", CAB.x0 - 0.008, [[s * (q0 - 0.04), h0 - 0.04], [s * (q1 + 0.04), h0 - 0.04], [s * (q1 + 0.04), h1 + 0.04], [s * (q0 - 0.04), h1 + 0.04]], 1);
      endField(t, "glass", CAB.x0 - 0.014, [[s * q0, h0], [s * q1, h0], [s * q1, h1], [s * q0, h1]], 1);
    }
  });
  m.scope("cab lettering", () => {
    const h = 0.2;
    const a = 2.15 * h, b = SY_NUMBER.length * h * 0.55 + (SY_NUMBER.length - 1) * h * 0.2;
    const u = -(a + 0.05 + b) / 2;
    for (const s of [-1, 1]) onSide(t, "white", s, 11.62, 2.36, z + 0.005, [...hanzi(SHANGYOU, u, -h / 2, h), ...figures(SY_NUMBER, u + a + 0.05 + b / 2, h, 0.2)]);
  });
  m.scope("cab rear", () => {
    // the narrower vestibule behind the sides with its tall window, under the long roof
    const w = 1.34;
    t.section("sheet", CAB.x1 - 0.01, 13.0, mirrored([[w, 1.9], [w, 3.82], [1.2, 3.94], [0.9, 4.05], [0.4, 4.14]]));
    endField(t, "dark", 13.006, mirrored([[0.66, 1.95], [0.66, 3.75]]), -1);
    for (const s of [-1, 1]) {
      sideField(t, "seam", s, [[12.74, 2.82], [12.98, 2.82], [12.98, 3.52], [12.74, 3.52]], w + 0.006);
      sideField(t, "glass", s, [[12.765, 2.85], [12.955, 2.85], [12.955, 3.49], [12.765, 3.49]], w + 0.011);
    }
    // the roof's long overhang
    m.sweep("roof", "x", ROOF, t.X(CAB.x0 - 0.06), ROOF, t.X(END - 0.02), true);
  });
  m.scope("cab roof", () => {
    // the ventilator's raised lid, the whistle's stand ahead of it
    t.box("roof", 11.5, 12.5, 4.19, 4.28, -0.42, 0.42);
    t.box("fitting", 11.45, 12.55, 4.28, 4.305, -0.46, 0.46);
    t.cylY("fitting", 11.16, -0.3, 4.16, 4.32, 0.04, 6);
    t.cylX("steel", 11.02, 11.3, -0.3, 4.34, 0.04, 6);
  });
  m.scope("cab steps", () => {
    for (const s of [-1, 1]) {
      // the ladder under the door: two straps, three treads, clear behind the truck
      for (const x of [12.58, 12.94]) t.sideBox("black", s, x, x + 0.04, 0.46, 1.9, 1.26, 1.3);
      for (const y of [0.46, 0.86, 1.28]) t.sideBox("fitting", s, 12.56, 13.0, y, y + 0.035, 1.16, 1.42);
      // the white grab rails beside the door
      for (const x of [12.72, 13.03]) pipe(t, "white", [[x, 3.4, s * (x < 13 ? z + 0.02 : 1.36)], [x, 3.3, s * 1.44], [x, 2.0, s * 1.44], [x, 1.92, s * 1.38]], 0.02, 4);
    }
  });
}

export function engineBody(t: Steam): void {
  boiler(t);
  front(t);
  board(t);
  below(t);
  cab(t);
}
