// The CSD 456.0 "Krasin" (1'D2' h2t, CKD 1928-1932, first numbered 446.0) as 456.025
// ran its last year at Louny in 1971-72: black, a red star on a shelf over the big dished
// door, the curved apron that sweeps from the smokebox down to the beam, waisted cylinder
// casings, one long dome casing, straight side tanks of which the left one starts behind
// the compressor, and the bunker that overhangs the rear beam. All 27 were scrapped. Drawn
// on the steam kit's running gear (steamLoco.ts, steamGear.ts) with a body of its own; the
// plates, the star, lamps and buffers are csdSteamParts.ts.
//
// Measured on the dimensioned line drawing (55 px/m: 14,905 mm over the buffers, 11,560 mm
// wheelbase, axis 3,200 mm) and across on four photographs whose cameras were solved on it
// (assets/steam-456-0/SOURCES.md; good to 3 - 6 cm):
//   axles 1.575, 4.325, 6.045, 7.765, 9.485, 11.135 and 13.135 m; ring 1.33, radius 0.945,
//   door 0.82; chimney 2.36, 4.63 high; dome casing 4.05 - 6.42 to 4.55; turret 8.36;
//   cylinder casing 2.36 - 3.28 from 0.43; right tank from 3.3, left from 4.85, 1.44 - 2.67
//   m high; cab 10.13 - 12.65, door 11.65 - 12.16, vents to 4.37; bunker foot to 14.36,
//   from 2.5 up to 14.65, 1.5 out, its upper part 0.95 out to 4.0, boards to 4.3.
// See docs/models/recognisable-steam.md.
//
// Every length is in metres along the locomotive from its front buffer heads,
// y up from the rail top, z to its right.

import { beamLamp, couplingAndHose, csdNumberPlate, csdPalette, doorX, grabRail, onEnd, redStar, roundBuffers } from "./csdSteamParts.ts";
import { hoop, line, lying, onSide, panel, pipe, rounded, sheet, sideText, turned, type Place } from "./fr241pParts.ts";
import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { LocoSpec } from "./steamLoco.ts";
import { mirrored, type Pt, type Steam } from "./steamParts.ts";

export const CSD456_NUMBER = "456.025";

const LEAD = 1.575;
const COUPLED = [4.325, 6.045, 7.765, 9.485];
const TRAIL = [11.135, 13.135];
const LENGTH = 14.905;
/** The outer faces of the two buffer beams. */
const BEAM = 0.61;
const REAR_BEAM = 14.28;
const PLATFORM = 1.235;

const AXIS = 3.2;
const R = 0.945;
const N = 24;
const DOOR = { x: 1.31, y: AXIS, ring: R, r: 0.82, dish: 0.24 };
/** The smokebox's rear joint. */
const BARREL0 = 3.5;
const circle = (r: number, y = AXIS): Ring => ngon(N, r, 0, 0, y);
/** The boiler's half width at height y. */
const skin = (y: number): number => Math.sqrt(Math.max(0.01, R ** 2 - (y - AXIS) ** 2));
const area = (r: Ring): number => r.reduce((a, [x, z], i) => { const [u, v] = r[(i + 1) % r.length]!; return a + x * v - u * z; }, 0);
/** A plan (x, z) wound as the kit's lofts want it, whichever side it was mirrored to. */
const wound = (r: Ring): Ring => (area(r) * area(ngon(4, 1)) > 0 ? r : [...r].reverse());

/** The side tanks: the right one from x0, the left one from `left`, behind the compressor; `cut` is the raised part ahead of the second driver. */
const TANK = { x0: 3.3, left: 4.85, x1: 10.13, y0: 1.44, cut: 1.7, cutX: 5.55, top: 2.67, half: 1.47 };
const CAB = { x0: 10.13, door0: 11.65, door1: 12.16, x1: 12.65, sill: 2.97, eave: 3.55, half: 1.49 };
const BUNKER = { x1: 14.36, over: 14.65, y0: 1.44, step: 2.5, top: 3.0, half: 1.5, foot: 3.39, upper: 0.95, crown: 4.0, boards: 4.3 };

/** A pipe hugging the boiler at source x from height y0 down to y1. */
function hug(t: Steam, mt: string, s: number, x: (k: number) => number, y0: number, y1: number, r: number, n = 3, steps = 4): void {
  pipe(t, mt, Array.from({ length: steps + 1 }, (_, i): [number, number, number] => { const k = i / steps; const y = y0 + (y1 - y0) * k; return [x(k), y, s * (skin(y) + r + 0.012)]; }), r, n);
}

// --- the front ----------------------------------------------------------------------------------

function smokebox(t: Steam): void {
  const m = t.m;
  const { x, y, r } = DOOR;
  m.scope("smokebox", () => {
    hoop(t, "smokebox", x + 0.1, circle(R), BARREL0, circle(R));
    hoop(t, "smokebox", x + 0.02, circle(R + 0.012), x + 0.12, circle(R + 0.012));
    hoop(t, "smokebox", x + 0.12, circle(R + 0.012), x + 0.121, circle(R));
    hoop(t, "strap", x + 0.0, circle(r + 0.035), x + 0.02, circle(R + 0.012));
    // the rivets round its front edge
    for (let i = 0; i < 32; i++) {
      const [a, b] = [(i / 32) * Math.PI * 2, 0.014];
      const P = (dx: number, w: number): Vec3 => [t.X(x + 0.07) + dx, y + (R + 0.016) * Math.sin(a) + w * Math.cos(a), (R + 0.016) * Math.cos(a) - w * Math.sin(a)];
      if (Math.sin(a) < -0.5) continue;
      m.facets("strap", [P(-b, -b), P(b, -b), P(b, b), P(-b, -b), P(b, b), P(-b, b)], [0, Math.sin(a), Math.cos(a)]);
    }
  });
  m.scope("smokebox door", () => {
    // one dished sheet out to a sharp rim: no dogs, no white strap
    const rows = [1, 0.9, 0.65, 0.33];
    hoop(t, "door", x + 0.02, circle(r + 0.036), doorX(DOOR, r) + 0.015, circle(r));
    for (let i = 0; i + 1 < rows.length; i++) hoop(t, "door", doorX(DOOR, rows[i]! * r) + (i ? 0 : 0.015), circle(rows[i]! * r), doorX(DOOR, rows[i + 1]! * r), circle(rows[i + 1]! * r), i + 2 === rows.length);
    // two short straps to the hinge rod on the engine's left
    for (const e of [-1, 1]) {
      const at = (z: number, w: number): Vec3 => [t.X(doorX(DOOR, Math.hypot(z, e * 0.37)) - 0.016), y + e * 0.37 + w, z];
      m.slab("strap", [at(-0.45, -0.018), at(-0.45, 0.018), at(-0.72, 0.03), at(-0.72, -0.03)], [-0.03, 0, 0]);
      m.slab("strap", [at(-0.72, -0.03), at(-0.72, 0.03), [t.X(x - 0.08), y + e * 0.37 + 0.04, -0.93], [t.X(x - 0.08), y + e * 0.37 - 0.04, -0.93]], [-0.03, 0, 0]);
    }
    m.rod("strap", [t.X(x - 0.055), y - 0.47, -0.915], [t.X(x - 0.055), y + 0.47, -0.915], 0.035, 6);
    grabRail(t, "strap", [doorX(DOOR, 0.62) - 0.05, y - 0.02, 0.62], [doorX(DOOR, 0.62) - 0.05, y + 0.18, 0.62], [0.05, 0, 0], 0.012);
    // the pierced hand wheel in the middle, its handle hanging down
    const wx = 1.0;
    hoop(t, "strap", wx, ngon(14, 0.175, 0, 0, y), wx + 0.05, ngon(14, 0.175, 0, 0, y));
    hoop(t, "strap", wx - 0.02, ngon(14, 0.035, 0, 0, y), wx, ngon(14, 0.175, 0, 0, y), true);
    m.rod("strap", [t.X(wx + 0.02), y, 0], [t.X(1.09), y, 0], 0.05, 6);
    for (let i = 0; i < 5; i++) { const a = Math.PI / 2 + (i * Math.PI * 2) / 5; sheet(t, "inside", onEnd(t, 1, wx - 0.012), ngon(6, 0.038, 0, 0.112 * Math.cos(a), y + 0.112 * Math.sin(a)) as Pt[], [1, 0, 0]); }
    m.slab("strap", ([[-0.018, y - 0.02], [0.018, y - 0.02], [0.03, y - 0.26], [-0.01, y - 0.26]] as Pt[]).map(onEnd(t, 1, wx - 0.05)), [-0.025, 0, 0]);
  });
  m.scope("lamp shelf", () => {
    // the headlight's shelf, empty but for the star on its lip
    t.box("strap", 1.02, x + 0.03, 4.005, 4.03, -0.14, 0.14);
    for (const z of [-0.12, 0.1]) m.slab("strap", [[t.X(1.05), 4.004, z], [t.X(1.28), 4.004, z], [t.X(1.28), 3.88, z]], [0, 0, 0.02]);
  });
  redStar(t, 1, 1.0, 4.0, 0, 0.13, "strap");
}

/** The saddle's side plate from the smokebox down to the beam, over the platform: the curve the front is known by. */
const APRON: Pt[] = [[1.9, 2.45], [1.89, 2.12], [1.86, 1.98], [1.79, 1.87], [1.66, 1.78], [1.3, 1.6], [0.66, 1.26]];
const APRON_Z = 0.72;

function front(t: Steam): void {
  const m = t.m;
  m.scope("apron", () => {
    for (let i = 0; i + 1 < APRON.length; i++) {
      const [p, q] = [APRON[i]!, APRON[i + 1]!];
      const n: Vec3 = [p[1] - q[1], p[0] - q[0], 0];
      const P = (c: Pt, z: number): Vec3 => [t.X(c[0]), c[1], z];
      m.facets("grey", [P(p, -APRON_Z), P(p, APRON_Z), P(q, APRON_Z), P(p, -APRON_Z), P(q, APRON_Z), P(q, -APRON_Z)], n);
      // the sides, down to the platform
      for (const s of [-1, 1]) if (p[0] !== q[0]) sheet(t, "black", onSide(t, s, APRON_Z), [[p[0], PLATFORM], p, q, [q[0], PLATFORM]], [0, 0, s]);
    }
    for (const s of [-1, 1]) t.sideBox("black", s, 1.88, 2.6, PLATFORM, 2.56, APRON_Z - 0.04, APRON_Z);
    t.box("black", 2.6, 2.62, PLATFORM, 2.5, -APRON_Z, APRON_Z);
    // the edge angle along its foot, the box step on the slope
    t.box("strap", 0.63, 0.69, PLATFORM, 1.275, -APRON_Z - 0.01, APRON_Z + 0.01);
    t.box("black", 1.1, 1.52, 1.47, 1.68, -0.3, 0.3);
    t.box("strap", 1.05, 1.54, 1.68, 1.705, -0.34, 0.34);
  });
  m.scope("front platform", () => {
    t.box("black", BEAM - 0.01, 2.3, PLATFORM - 0.03, PLATFORM, -1.27, 1.27);
    t.box("black", 2.3, 2.62, PLATFORM - 0.03, PLATFORM, -0.59, 0.59);
    for (const s of [-1, 1]) {
      // the plate beside the wheel with its two openings, the step on its foot
      const z = 1.24;
      panel(t, "grey", s, [[0.615, 0.43], [1.1, 0.43], [1.1, 0.84], [0.615, 0.84]], z, 0.02);
      panel(t, "grey", s, [[0.615, 0.84], [1.15, 0.84], [1.13, 1.05], [0.615, 1.199]], z, 0.02);
      panel(t, "grey", s, [[0.615, 1.199], [1.13, 1.05], [1.4, 1.13], [2.2, 1.16], [2.2, 1.199]], z, 0.02);
      for (const y of [[0.93, 1.06], [0.52, 0.67]] as const) sheet(t, "inside", onSide(t, s, z + 0.003), rounded(0.73, 0.98, y[0], y[1], 0.03, 1), [0, 0, s]);
      t.sideBox("black", s, 0.62, 1.08, 0.435, 0.455, 0.98, 1.44);
      m.slab("black", [[t.X(0.7), 0.455, s * 1.24], [t.X(0.7), 0.455, s * 1.42], [t.X(0.7), 0.7, s * 1.24]], [-0.02, 0, 0]);
      beamLamp(t, 1, 0.7, 1.53, s * 0.92, PLATFORM, { r: 0.14, ring: "strap" });
      // the white rail from the smokebox's flank over the lamps to the platform's edge
      m.scope("white rail", () => pipe(t, "white", [[2.15, 2.46, s * 0.86], [1.34, 2.46, s * 0.92], [1.12, 2.44, s * 0.98], [0.78, 2.18, s * 1.09], [0.68, 1.98, s * 1.12], [0.67, 1.75, s * 1.13], [0.68, PLATFORM, s * 1.13]], 0.021, 5));
    }
  });
  beam(t, 1, BEAM, 0);
  m.scope("front guard", () => {
    // the plate that closes the frame under the beam, lamp irons and guard irons
    t.box("grey", BEAM - 0.01, BEAM + 0.02, 0.27, 0.86, -0.75, 0.75);
    sheet(t, "inside", onEnd(t, 1, BEAM - 0.015), rounded(-0.42, 0.42, 0.4, 0.54, 0.03, 1), [1, 0, 0]);
    for (const s of [-1, 1]) t.sideBox("black", s, 0.96, 0.99, 0.1, 0.9, 0.7, 0.78);
  });
}

/** A beam with round buffers, coupling and hoses; the front one and the rear one are alike. */
function beam(t: Steam, e: number, face: number, head: number): void {
  t.m.scope(e > 0 ? "front draw gear" : "rear draw gear", () => {
    const back = (d: number) => face + e * d;
    t.box("beam", face, back(0.07), 0.86, 1.199, -1.23, 1.23);
    roundBuffers(t, e, face, head, 0.225);
    couplingAndHose(t, e, face);
    for (const z of [-0.6, 0.6]) pipe(t, "black", [[back(-0.02), 1.12, z], [back(-0.1), 1.02, z], [back(-0.13), 0.75, z], [back(-0.04), 0.55, z * 0.9]], 0.032, 3);
  });
}

/** What stands on the cylinders: the lubricators' box and pumps with their fan of thin pipes; the compressor on the left. */
function beside(t: Steam): void {
  const m = t.m;
  m.scope("lubricators", () => {
    for (const s of [-1, 1]) {
      t.sideBox("black", s, 2.34, 3.3, 2.03, 2.06, 0.74, 1.36);
      t.sideBox("smokebox", s, 2.44, 2.78, 2.06, 2.54, 0.92, 1.3);
      t.sideBox("strap", s, 2.42, 2.8, 2.54, 2.56, 0.9, 1.32);
      for (let i = 0; i < 4; i++) {
        const z = 0.96 + i * 0.09;
        pipe(t, "fitting", [[2.44, 2.2, s * z], [2.34, 2.24, s * z], [2.28, 1.95 + i * 0.05, s * (z - 0.06)], [2.3, 1.62, s * (0.8 + i * 0.03)]], 0.012, 3);
      }
      if (s > 0) for (const x of [2.93, 3.12]) {
        m.rod("fitting", [t.X(x), 2.06, s * 1.24], [t.X(x), 2.26, s * 1.24], 0.045, 6);
        m.rod("smokebox", [t.X(x), 2.26, s * 1.24], [t.X(x), 2.48, s * 1.24], 0.08, 8);
        m.rod("fitting", [t.X(x), 2.48, s * 1.24], [t.X(x), 2.53, s * 1.24], 0.03, 5);
      }
      // the lagged pipe from the smokebox's foot down behind the casing
      pipe(t, "strap", [[2.06, 2.62, s * 0.8], [2.12, 2.36, s * 0.86], [2.14, 1.3, s * 0.86]], 0.035, 4);
    }
  });
  m.scope("compressor", () => {
    const [cx, cz] = [3.86, -1.2];
    const post = (mt: string, y0: number, y1: number, r: number, n = 10) => m.rod(mt, [t.X(cx), y0, cz], [t.X(cx), y1, cz], r, n);
    t.sideBox("black", -1, 3.28, TANK.left + 0.01, 1.69, 1.725, 0.72, 1.46);
    t.sideBox("black", -1, 3.6, TANK.left, 1.725, 2.6, 0.72, 0.9);
    post("smokebox", 1.725, 2.2, 0.17, 8);
    for (let i = 0; i < 4; i++) post("strap", 1.77 + i * 0.11, 1.82 + i * 0.11, 0.235, 9);
    post("fitting", 2.2, 2.36, 0.1, 6);
    post("smokebox", 2.36, 2.74, 0.19);
    post("strap", 2.74, 2.78, 0.21);
    post("fitting", 2.78, 2.86, 0.08, 6);
    pipe(t, "strap", [[cx, 2.6, cz + 0.17], [cx + 0.05, 2.7, -1.0], [cx + 0.1, 3.1, -(skin(3.1) + 0.05)], [cx + 0.1, 3.4, -(skin(3.4) + 0.05)]], 0.03, 4);
  });
}

// --- the boiler and the tanks -------------------------------------------------------------------

/** The dome casing's plan, `g` proud of its wall. */
const domePlan = (t: Steam, g: number): Ring => wound(rounded(4.05 - g, 6.42 + g, -0.43 - g, 0.43 + g, 0.26 + g * 0.5, 3).map(([x, z]): [number, number] => [t.X(x), z]));

function boiler(t: Steam): void {
  const m = t.m;
  m.scope("boiler", () => {
    hoop(t, "lagging", BARREL0, circle(R), CAB.x0 + 0.04, circle(R));
    // the smokebox's lap, the lagging's bands
    hoop(t, "strap", BARREL0 - 0.02, circle(R + 0.01), BARREL0 + 0.07, circle(R + 0.01));
    for (const x of [5.07, 6.92, 8.42, 8.8]) for (const s of [-1, 1]) hug(t, "strap", s, () => x, 4.13, 2.6, 0.011, 3, 4);
  });
  m.scope("firebox", () => {
    t.box("black", 8.8, 11.4, 1.0, 2.5, -0.72, 0.72);
    t.box("black", 3.35, 8.8, 1.5, 2.45, -0.5, 0.5);
  });
  m.scope("chimney", () => {
    m.emit("smoke", [t.X(2.36), 4.66, 0], 0.26);
    turned(t, "smokebox", 2.36, 0, [[0.44, 3.98], [0.33, 4.18], [0.29, 4.28], [0.285, 4.42], [0.33, 4.48], [0.4, 4.52], [0.4, 4.57], [0.345, 4.63]], 16);
    sheet(t, "inside", ([u, v]) => [t.X(2.36) + u, 4.633, v], ngon(14, 0.28, 0, 0, 0) as Pt[], [0, 1, 0]);
  });
  m.scope("dome casing", () => {
    // one casing over the front sand box, the dome and the rear sand box: a wall, a lip, a rounded lid
    const rows: Pt[] = [[0.1, 3.9], [0.02, 4.13], [0, 4.2], [0, 4.29], [0.025, 4.3], [0.02, 4.34], [-0.05, 4.46], [-0.17, 4.53], [-0.27, 4.55]];
    for (let i = 0; i + 1 < rows.length; i++) m.loft("lagging", domePlan(t, rows[i]![0]), rows[i]![1], domePlan(t, rows[i + 1]![0]), rows[i + 1]![1], i + 2 === rows.length);
    for (const s of [-1, 1]) {
      for (const x of [4.78, 5.7]) {
        t.sideBox("strap", s, x - 0.025, x + 0.025, 4.1, 4.31, 0.42, 0.46);
      }
      // the works plate
      m.slab("steel", rounded(5.12, 5.38, 4.16, 4.27, 0.02, 1).map(onSide(t, s, 0.445)), [0, 0, -s * 0.02]);
    }
  });
  m.scope("mountings", () => {
    // the safety valves' cone, the round valve behind the chimney, the pipe stub before it
    turned(t, "lagging", 8.36, 0, [[0.28, 4.08], [0.24, 4.17], [0.17, 4.37], [0.1, 4.39]], 12);
    m.rod("fitting", [t.X(8.36), 4.38, 0], [t.X(8.36), 4.47, 0], 0.06, 6);
    turned(t, "smokebox", 3.02, 0, [[0.09, 4.1], [0.14, 4.17], [0.14, 4.22], [0.08, 4.29], [0.03, 4.31]], 10);
    t.box("fitting", 1.62, 1.92, 4.12, 4.19, -0.08, 0.08);
    m.rod("fitting", [t.X(1.86), 4.18, 0.03], [t.X(1.86), 4.36, 0.03], 0.02, 4);
    for (const s of [-1, 1]) {
      // four sand pipes, in pairs from both ends of the dome casing
      for (const [a, b] of [[4.32, 3.88], [4.5, 4.66], [5.98, 5.76], [6.12, 6.24]] as const) hug(t, "strap", s, (k) => a + (b - a) * Math.min(1, k * 2.4), 4.06, 2.62, 0.02, 3, 6);
      // the two stop valves: wheel, body and the lagged pipe down to the tank's top
      for (const [x, y] of [[4.15, 3.44], [5.48, 3.46]] as const) {
        t.sideBox("strap", s, x - 0.07, x + 0.07, y - 0.09, y + 0.1, skin(y) - 0.02, 1.1);
        m.scope("hand wheel", () => {
          line(t, "strap", onSide(t, s, 1.14), [0, 0, s], ngon(8, 0.075, 0, x + 0.16, y + 0.02) as Pt[], 0.022, { closed: true });
          m.rod("strap", [t.X(x + 0.16), y + 0.02, s * 0.95], [t.X(x + 0.16), y + 0.02, s * 1.135], 0.018, 4);
        });
        pipe(t, "strap", [[x, y - 0.06, s * 1.03], [x + 0.02, 3.0, s * 1.03], [x + 0.08, 2.82, s * 1.05], [x + 0.5, 2.76, s * 1.08], [x + 1.6, 2.74, s * 1.08]], 0.04, 4);
      }
      // treads under the dome casing
      for (const x of [4.94, 6.12]) {
        t.sideBox("black", s, x - 0.2, x + 0.2, 3.09, 3.115, 0.92, 1.16);
        m.slab("black", [[t.X(x) + 0.015, 3.09, s * 1.14], [t.X(x) + 0.015, 3.09, s * 0.93], [t.X(x) + 0.015, 2.95, s * 0.93]], [-0.03, 0, 0]);
      }
      // the handrail from the cab to the smokebox, dropping round its flank; the long rod under it
      const hy = 3.8;
      const hz = skin(hy) + 0.07;
      pipe(t, "strap", [[CAB.x0, hy, s * hz], [2.28, hy, s * hz], [2.17, hy - 0.08, s * (skin(3.72) + 0.06)], [2.17, 3.5, s * (skin(3.5) + 0.05)], [2.17, 3.2, s * (R + 0.05)], [2.17, 2.62, s * (skin(2.62) + 0.05)]], 0.015, 3);
      for (const x of [2.5, 4.1, 5.95, 7.6, 9.1]) m.rod("strap", [t.X(x), hy, s * hz], [t.X(x), hy - 0.07, s * (skin(hy - 0.07) - 0.01)], 0.013, 3, false);
      pipe(t, "strap", [[CAB.x0, 3.01, s * 1.03], [2.25, 3.01, s * 1.03], [2.2, 2.72, s * 0.98]], 0.017, 3);
      for (const x of [3.3, 5.2, 7.4, 9.2]) m.rod("strap", [t.X(x), 3.01, s * 1.03], [t.X(x), 3.01, s * 0.92], 0.012, 3, false);
      // the bundle of pipes on the tank's top
      for (const [z, r, x] of [[1.14, 0.03, 5.0], [1.24, 0.022, 5.4]] as const) pipe(t, "strap", [[CAB.x0, 2.72, s * z], [x, 2.72, s * z]], r, 4);
      // wash-out plugs on the firebox and the smokebox's flank
      for (const [x, y] of [[8.98, 3.86], [9.62, 3.86]] as const) m.rod("strap", [t.X(x), y, s * (skin(y) - 0.02)], [t.X(x), y + 0.02, s * (skin(y) + 0.03)], 0.055, 6);
    }
  });
}

function tanks(t: Steam): void {
  const m = t.m;
  const { x1, y0, cut, cutX, top, half } = TANK;
  m.scope("side tanks", () => {
    for (const s of [-1, 1]) {
      const x0 = s > 0 ? TANK.x0 : TANK.left;
      const c = 0.13;
      // the raised front part with its rounded corner, then the full depth
      const nose = (x: number): Ring => wound(([[x0, 0.73], [x0, half - c], [x0 + c * 0.3, half - c * 0.3], [x0 + c, half], [x, half], [x, 0.73]] as Pt[]).map(([u, z]): [number, number] => [t.X(u), s * z]));
      const under = (r: Ring, y: number) => m.facets("black", r.flatMap((q, i, o) => (i < 2 ? [] : [o[0]!, o[i - 1]!, q])).map(([x, z]): Vec3 => [x, y, z]), [0, -1, 0]);
      m.prism("paint", nose(x1), cut, top);
      under(nose(cutX), cut);
      const deep = wound(([[cutX, 0.73], [cutX, half], [x1, half], [x1, 0.73]] as Pt[]).map(([u, z]): [number, number] => [t.X(u), s * z]));
      const back = wound(([[cutX + 0.16, 0.73], [cutX + 0.16, half], [x1, half], [x1, 0.73]] as Pt[]).map(([u, z]): [number, number] => [t.X(u), s * z]));
      const mid = wound(([[cutX + 0.045, 0.73], [cutX + 0.045, half], [x1, half], [x1, 0.73]] as Pt[]).map(([u, z]): [number, number] => [t.X(u), s * z]));
      m.loft("paint", back, y0, back, y0 + 0.08, false);
      m.loft("paint", back, y0 + 0.08, mid, y0 + 0.2, false);
      m.loft("paint", mid, y0 + 0.2, deep, cut, false);
      under(back, y0);
      // the angle along the top and the foot, the plates' joints and the hatch
      const at = onSide(t, s, half + 0.004);
      const put = (o: readonly Pt[], w: number, off = 0.004) => line(t, "seam", onSide(t, s, half + off), [0, 0, s], o, w);
      put([[x0 + c, top - 0.03], [x1, top - 0.03]], 0.012);
      line(t, "seam", at, [0, 0, s], [[x0 + c, cut + 0.03], [cutX - 0.03, cut + 0.03], [cutX + 0.11, y0 + 0.13], [cutX + 0.2, y0 + 0.03], [x1, y0 + 0.03]], 0.014);
      for (const x of [4.94, 5.78, 7.42, 8.38]) if (x > x0 + 0.2) put([[x, (x < cutX + 0.1 ? cut : y0) + 0.05], [x, top - 0.05]], 0.016, 0.006);
      put([[8.75, 1.52], [9.95, 1.52], [9.95, 2.42], [8.75, 2.42], [8.75, 1.52]], 0.012, 0.0055);
      // the filler's lid on top
      t.sideBox("paint", s, 8.0, 8.62, top, top + 0.05, 1.02, 1.4);
    }
  });
}

// --- the cab and the bunker ---------------------------------------------------------------------

/** The cab roof's right half: the side bends in over the eave to the row of vents. */
const ROOF: Pt[] = [[CAB.half, CAB.eave], [1.47, 3.66], [1.4, 3.79], [1.27, 3.91], [1.06, 4.01], [0.74, 4.09]];
const VENT = { top: 4.33, half: 0.74 };
/** The door's opening over the sill, its upper corners rounded. */
const OPENING: Pt[] = [[12.28, CAB.sill], [12.28, 3.42], [12.24, 3.55], [12.12, 3.6], [11.14, 3.6], [11.02, 3.55], [10.97, 3.42], [10.97, CAB.sill]];

function cab(t: Steam): void {
  const m = t.m;
  const { x0, x1, door0, door1, sill, half, eave } = CAB;
  const T = 0.03;
  m.scope("cab", () => {
    for (const s of [-1, 1]) {
      const at = onSide(t, s, half + 0.004);
      m.scope("sheets", () => {
        panel(t, "paint", s, [[x0, TANK.y0], [door0, TANK.y0], [door0, sill], [x0, sill]], half, T);
        panel(t, "paint", s, [[x0, sill], [10.97, sill], [10.97, 3.42], [10.97, eave], [x0, eave]], half, T);
        panel(t, "paint", s, [[12.28, sill], [x1, sill], [x1, eave], [12.28, eave]], half, T);
        // the opening's round shoulders reach up into the roof's bend
        panel(t, "paint", s, [[10.97, 3.42], [11.02, 3.55], [10.97, 3.55]], half, T);
        panel(t, "paint", s, [[12.28, 3.42], [12.28, 3.55], [12.24, 3.55]], half, T);
        // the door leaf, set in behind its two rails
        panel(t, "paint", s, [[door0, TANK.y0], [door1, TANK.y0], [door1, sill], [door0, sill]], half - 0.05, T);
        t.sideBox("strap", s, 10.95, 12.3, sill - 0.012, sill + 0.012, half - 0.04, half + 0.02);
        line(t, "strap", onSide(t, s, half + 0.006), [0, 0, s], OPENING, 0.03);
      });
      m.scope("side windows", () => {
        const w: Pt[] = [[10.4, 3.08], [10.44, 3.04], [10.72, 3.04], [10.76, 3.08], [10.76, 3.38], [10.7, 3.47], [10.6, 3.5], [10.56, 3.5], [10.46, 3.47], [10.4, 3.38]];
        line(t, "strap", onSide(t, s, half + 0.005), [0, 0, s], w, 0.03, { closed: true });
        sheet(t, "glass", onSide(t, s, half + 0.007), w, [0, 0, s]);
        sheet(t, "glass", onSide(t, s, half - T - 0.004), w, [0, 0, -s]);
        // the sliding pane, pushed forward in the opening
        const p: Pt[] = [[11.0, sill + 0.014], [11.36, sill + 0.014], [11.36, 3.54], [11.0, 3.54]];
        for (const [z, k] of [[half - 0.05, 1], [half - 0.054, -1]] as const) sheet(t, "glass", onSide(t, s, z), p, [0, 0, k * s]);
        line(t, "strap", onSide(t, s, half - 0.045), [0, 0, s], [[11.36, sill], [11.36, 3.57]], 0.035);
      });
      m.scope("cab fittings", () => {
        for (const x of [door0 - 0.05, door1 + 0.05]) grabRail(t, "strap", [x, 1.42, s * (half + 0.04)], [x, sill + 0.02, s * (half + 0.04)], [0, 0, -s * 0.05], 0.015);
        line(t, "seam", at, [0, 0, s], [[x0 + 0.02, 1.47], [x0 + 0.02, eave]], 0.016);
        // the white enamel strip by the door, the lettering, the depot's small plates
        const put = (mt: string, a: number, b: number, y0: number, y1: number, off = 0.006) => sheet(t, mt, onSide(t, s, half + off), [[a, y0], [b, y0], [b, y1], [a, y1]], [0, 0, s]);
        put("white", 11.43, 11.49, 2.4, 2.66);
        sideText(t, "white", s, "\u010cSD", 10.86, 2.47, 0.085, 0.05, 0.024, half + 0.005, 0.012);
        put("white", 10.79, 10.93, 1.94, 1.985);
        put("cap", 10.74, 10.98, 1.58, 1.8);
        put("white", 10.8, 10.92, 1.64, 1.75, 0.008);
        for (let i = 0; i < 3; i++) put("seam", 11.15, 11.4, 1.62 + i * 0.06, 1.65 + i * 0.06);
      });
      m.scope("cab ends", () => {
        // the walls beside boiler and bunker with a tall lookout under a hood
        const wall = (x: number, e: number, foot: number, inner: number) => {
          const sec: Pt[] = [[inner, foot], [half - T, foot], [half - T, eave], [1.36, 3.79], [1.04, 3.98], [inner, 4.05]];
          m.slab("paint", sec.map(([z, y]): Vec3 => [t.X(x), y, s * z]), [-e * T, 0, 0]);
          const w: Pt[] = [[1.0, 3.05], [1.36, 3.05], [1.36, 3.46], [1.28, 3.62], [1.0, 3.68]];
          const face = (off: number): Place => ([z, y]) => [t.X(x) + e * off, y, s * z];
          line(t, "strap", face(0.005), [e, 0, 0], w, 0.03, { closed: true });
          sheet(t, "glass", face(0.007), w, [e, 0, 0]);
          sheet(t, "glass", face(-T - 0.004), w, [-e, 0, 0]);
          const hood: Pt[] = [[1.485, eave], [1.41, 3.78], [1.28, 3.9], [1.05, 4.0]];
          for (let i = 0; i + 1 < hood.length; i++) {
            const [a, b] = [hood[i]!, hood[i + 1]!];
            m.slab("paint", [[t.X(x) - e * 0.02, a[1], s * a[0]], [t.X(x) - e * 0.02, b[1], s * b[0]], [t.X(x) + e * 0.28, b[1], s * b[0]], [t.X(x) + e * 0.28, a[1], s * a[0]]], [0, -0.018, -s * 0.012]);
          }
        };
        wall(x0 + 0.003, 1, TANK.top, 0.7);
        wall(x1 - 0.003, -1, BUNKER.top - 0.02, 0.7);
      });
    }
    m.scope("roof", () => {
      const [a, b] = [x0, x1];
      const last = ROOF.length - 1;
      for (const s of [-1, 1]) for (let i = 0; i < last; i++) {
        const [p, q] = [ROOF[i]!, ROOF[i + 1]!];
        const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
        const n: Pt = [(q[1] - p[1]) / l, (p[0] - q[0]) / l];
        const P = (c: Pt, x: number, d: number): Vec3 => [t.X(x), c[1] - n[1] * d, s * (c[0] - n[0] * d)];
        const V: Vec3 = [0, n[1], s * n[0]];
        const four = (mt: string, o: Vec3[], v: Vec3) => m.facets(mt, [o[0]!, o[1]!, o[2]!, o[0]!, o[2]!, o[3]!], v);
        four("paint", [P(p, a, 0), P(p, b, 0), P(q, b, 0), P(q, a, 0)], V);
        four("inside", [P(p, a, T), P(p, b, T), P(q, b, T), P(q, a, T)], [0, -V[1], -V[2]]);
        if (i === 0) four("inside", [P(p, a, 0), P(p, b, 0), P(p, b, T), P(p, a, T)], [0, -1, 0]);
        four("paint", [P(p, a, 0), P(p, a, T), P(q, a, T), P(q, a, 0)], [1, 0, 0]);
        four("paint", [P(p, b, 0), P(p, b, T), P(q, b, T), P(q, b, 0)], [-1, 0, 0]);
      }
      // the gutter over the door
      for (const s of [-1, 1]) pipe(t, "strap", [[10.94, 3.72, s * 1.475], [11.0, 3.68, s * 1.485], [12.2, 3.68, s * 1.485], [12.28, 3.72, s * 1.475]], 0.014, 3);
    });
    m.scope("roof vents", () => {
      // the raised box along the middle, open slots in its sides, a lip round its top
      t.box("paint", x0, x1, 4.05, VENT.top, -VENT.half, VENT.half);
      t.box("strap", x0 - 0.03, x1 + 0.02, VENT.top, VENT.top + 0.035, -VENT.half - 0.03, VENT.half + 0.03);
      for (const s of [-1, 1]) for (const x of [10.29, 10.88, 11.54, 12.18]) sheet(t, "inside", onSide(t, s, VENT.half + 0.004), [[x, 4.14], [x + 0.3, 4.14], [x + 0.3, 4.24], [x, 4.24]], [0, 0, s]);
      // its nose sloping down to the firebox, the hatch and the whistle
      m.slab("paint", ([[x0, 4.29], [x0, 4.0], [9.4, 4.0], [9.4, 4.12]] as Pt[]).map(onSide(t, 1, 0.55)), [0, 0, -1.1]);
      t.box("strap", 11.05, 11.95, VENT.top + 0.035, VENT.top + 0.075, -0.4, 0.4);
      m.rod("brass", [t.X(10.5), VENT.top + 0.03, 0.2], [t.X(10.5), VENT.top + 0.2, 0.2], 0.035, 6);
    });
    m.scope("backhead", () => {
      t.box("black", x0 + 0.04, x1 - 0.04, TANK.y0 + 0.01, TANK.y0 + 0.06, -1.405, 1.405);
      t.section("black", x0 + 0.05, 10.75, mirrored([[0.8, 1.51], [0.98, 2.6], [0.95, 3.4], [0.7, 3.85], [0.3, 3.98]]));
      t.box("inside", x1 - 0.1, x1 - 0.045, 1.51, 2.99, -1.44, 1.44);
      t.box("inside", x1 - 0.1, x1 - 0.045, 2.99, 4.04, -0.98, 0.98);
    });
  });
}

function bunker(t: Steam): void {
  const m = t.m;
  const { x1, over, y0, step, top, half, foot, upper, crown, boards } = BUNKER;
  const x0 = CAB.door1;
  const c = 0.06;
  const plan = (e: number, z: number): Ring => wound(([[x0, z], [e - c, z], [e, z - c], [e, c - z], [e - c, -z], [x0, -z]] as Pt[]).map(([x, w]): [number, number] => [t.X(x), w]));
  const under = (r: Ring, y: number) => m.facets("black", r.flatMap((q, i, o) => (i < 2 ? [] : [o[0]!, o[i - 1]!, q])).map(([x, z]): Vec3 => [x, y, z]), [0, -1, 0]);
  m.scope("bunker", () => {
    m.prism("paint", plan(x1, half), y0, step - 0.06, false);
    m.loft("paint", plan(x1, half), step - 0.06, plan(over, half + 0.012), step, false);
    m.prism("paint", plan(over, half + 0.012), step, top);
    under(plan(x1, half), y0);
    // over it the hipped part between two sloping flanks, then the narrow upright box
    const a = CAB.x1;
    t.section("paint", a, over, mirrored([[half + 0.012, top], [upper, foot]]));
    t.section("paint", a, over, mirrored([[upper, foot], [upper, crown]]));
    for (const s of [-1, 1]) {
      const at = onSide(t, s, half + 0.016);
      line(t, "seam", at, [0, 0, s], [[12.3, step + 0.01], [over - 0.03, step + 0.01]], 0.014);
      for (const x of [12.9, 13.65]) line(t, "seam", onSide(t, s, half + 0.004), [0, 0, s], [[x, y0 + 0.03], [x, step - 0.08]], 0.012);
      // the filler on the slope: a flat lid on dark cheeks with two ribs
      const z = (y: number) => s * (half + 0.012 - ((y - top) / (foot - top)) * (half + 0.012 - upper));
      for (const x of [13.15, 14.2]) m.slab("inside", [[t.X(x), 3.02, z(3.02)], [t.X(x), 3.25, z(3.25)], [t.X(x), 3.25, s * 1.36]], [-0.02, 0, 0]);
      m.facets("inside", [[t.X(13.15), 3.05, z(3.05) + s * 0.006], [t.X(14.2), 3.05, z(3.05) + s * 0.006], [t.X(14.2), 3.24, z(3.24) + s * 0.006], [t.X(13.15), 3.05, z(3.05) + s * 0.006], [t.X(14.2), 3.24, z(3.24) + s * 0.006], [t.X(13.15), 3.24, z(3.24) + s * 0.006]], [0, 0.8, s]);
      t.sideBox("paint", s, 13.1, 14.25, 3.25, 3.275, 1.1, 1.4);
      for (const x of [13.18, 13.68, 14.17]) t.sideBox("strap", s, x - 0.015, x + 0.015, 3.02, 3.25, 1.34, 1.37);
    }
    // the rear wall is one sheet from the overhang to the crown: rivets down its middle and its edges
    for (const s of [-1, 1]) line(t, "seam", onEnd(t, -1, over, 0.005), [-1, 0, 0], [[s * 0.89, step + 0.04], [s * 0.89, crown - 0.05]], 0.02);
    line(t, "seam", onEnd(t, -1, over, 0.006), [-1, 0, 0], [[0, step + 0.04], [0, crown - 0.03]], 0.014);
    line(t, "seam", onEnd(t, -1, over, 0.004), [-1, 0, 0], [[-half + 0.08, step + 0.035], [half - 0.08, step + 0.035]], 0.014);
    line(t, "seam", onEnd(t, -1, over, 0.004), [-1, 0, 0], [[-0.9, foot + 0.07], [0.9, foot + 0.07]], 0.01);
  });
  m.scope("bunker boards", () => {
    // the planks that raise the bunker over its steel crown
    const a = CAB.x1 + 0.09;
    for (const s of [-1, 1]) t.sideBox("plank", s, a, over, crown - 0.04, boards, upper + 0.002, upper + 0.03);
    t.box("plank", over - 0.03, over + 0.012, crown - 0.04, boards, -upper - 0.002, upper + 0.002);
    t.box("plank", a, a + 0.03, crown - 0.04, boards, -upper - 0.002, upper + 0.002);
    for (const s of [-1, 1]) line(t, "seam", onSide(t, s, upper + 0.034), [0, 0, s], [[a, 4.12], [over, 4.12]], 0.012);
    line(t, "seam", onEnd(t, -1, over + 0.012, 0.004), [-1, 0, 0], [[-upper, 4.12], [upper, 4.12]], 0.012);
    lumps(t, a + 0.03, over - 0.03, upper);
  });
  m.scope("rear rack", () => {
    // the fire irons' rack under the overhang
    const X = x1 + 0.13;
    m.rod("fitting", [t.X(X), 1.86, -1.2], [t.X(X), 1.86, 1.2], 0.022, 4);
    for (let i = 0; i < 7; i++) m.rod("fitting", [t.X(X), 1.86, -1.11 + i * 0.37], [t.X(X), 2.46, -1.11 + i * 0.37], 0.018, 4, false);
    for (const z of [-1.16, 1.16]) t.box("fitting", x1, X, 1.845, 1.875, z - 0.015, z + 0.015);
  });
  for (const s of [-1, 1]) {
    m.scope("rear lamp bracket", () => t.sideBox("black", s, REAR_BEAM - 0.1, 14.72, 1.31, 1.345, 0.9, 1.26));
    beamLamp(t, -1, 14.72, 1.62, s * 1.08, 1.345, { r: 0.135, ring: "strap" });
  }
}

/** The coal inside the boards: a fixed pattern of lumps. */
function lumps(t: Steam, a: number, b: number, half: number): void {
  const pts: Vec3[] = [];
  const at = (i: number, j: number): Vec3 => {
    const k = ((i * 37 + j * 61) % 17) / 17;
    const rim = i === 0 || i === 7 || j === 0 || j === 5;
    return [t.X(a + ((b - a) * i) / 7), rim ? 4.16 : 4.23 + 0.13 * k, -half + (2 * half * j) / 5];
  };
  for (let i = 0; i < 7; i++) for (let j = 0; j < 5; j++) { const [p, q, r, s] = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]; pts.push(p, q, r, p, r, s); }
  t.m.scope("coal", () => t.m.facets("coalLump", pts, [0, 1, 0]));
}

// --- below the tanks ----------------------------------------------------------------------------

function below(t: Steam): void {
  const m = t.m;
  m.scope("rear frames", () => {
    t.box("black", 11.7, 14.27, 0.88, 1.43, -0.6, 0.6);
    for (const s of [-1, 1]) t.sideBox("black", s, 13.75, 14.27, 0.88, 1.2, 0.95, 1.2);
    for (const s of [-1, 1]) t.sideBox("black", s, 13.68, 13.72, 0.14, 0.9, 0.7, 0.78);
  });
  m.scope("motion bracket", () => {
    for (const s of [-1, 1]) {
      // the two hangers the expansion link swings between
      t.sideBox("cast", s, 5.12, 5.2, 1.24, TANK.cut, 1.14, 1.2);
      t.sideBox("cast", s, 5.3, 5.38, 1.24, TANK.cut, 1.14, 1.2);
      t.sideBox("cast", s, 5.12, 5.38, 1.62, 1.699, 0.7, 1.14);
      t.sideBox("cast", s, 4.98, 5.06, 0.7, 1.68, 0.6, 0.68);
    }
  });
  m.scope("injectors", () => {
    for (const s of [-1, 1]) {
      // the long feed pipe under the tank, the injector under the cab
      pipe(t, "strap", [[5.7, 1.35, s * 1.36], [10.3, 1.35, s * 1.36], [10.55, 1.28, s * 1.34], [11.5, 1.26, s * 1.34]], 0.045, 5);
      lying(t, "cast", s * 1.36, 1.2, [[0.05, 10.62], [0.09, 10.7], [0.06, 10.82], [0.06, 11.0], [0.1, 11.08], [0.05, 11.2]], 7);
      for (const x of [10.76, 11.04]) m.rod("cast", [t.X(x), 1.04, s * 1.36], [t.X(x), 1.4, s * 1.36], 0.035, 6);
      for (const x of [6.9, 8.6, 10.4]) t.sideBox("strap", s, x - 0.02, x + 0.02, 1.33, 1.45, 1.3, 1.4);
      t.sideBox("black", s, 12.2, 12.46, 0.88, 1.12, 1.05, 1.38);
      t.sideBox("black", s, 12.3, 12.36, 1.12, 1.45, 1.15, 1.25);
    }
  });
  m.scope("cab steps", () => {
    for (const s of [-1, 1]) {
      for (const x of [11.64, 12.13]) t.sideBox("black", s, x, x + 0.03, 0.36, TANK.y0 + 0.02, 1.4, 1.45);
      for (const y of [0.36, 0.66, 0.96, 1.22]) t.sideBox("strap", s, 11.672, 12.128, y, y + 0.025, 1.2, 1.45);
    }
  });
}

// --- cylinders, motion, truck -------------------------------------------------------------------

/** The kit's cylinder reaches to the gland, so that its crosshead runs where the drawing has it. */
const CYL = { x0: 2.36, x1: 3.72, y: 0.8, r: 0.38 };
const CHEST = 1.38;
const CASE = [2.36, 3.28] as const;
/** The casing's outer line from its foot up, (out, up): round the cylinder, waisted over the valve chest. */
const CASE_LINE: Pt[] = [[0.62, 0.42], [1.12, 0.4], [1.33, 0.47], [1.47, 0.64], [1.52, 0.88], [1.52, 1.2], [1.47, 1.38], [1.37, 1.52], [1.28, 1.66], [1.24, 1.82], [1.24, 2.03]];

function dressing(m: MeshBuilder, s: number, c: { x0: number; x1: number; y: number; z: number; r: number }): void {
  const X = (x: number) => c.x1 + CYL.x0 - x;
  const [a, b] = CASE;
  const shim = { m, X } as unknown as Steam;
  // the sheet round chest and cylinder, its two ends in strips
  for (let i = 0; i + 1 < CASE_LINE.length; i++) {
    const [p, q] = [CASE_LINE[i]!, CASE_LINE[i + 1]!];
    const P = (o: Pt, x: number): Vec3 => [X(x), o[1], s * o[0]];
    m.facets("paint", [P(p, a), P(p, b), P(q, b), P(p, a), P(q, b), P(q, a)], [0, p[0] - q[0], s * (q[1] - p[1])]);
    if (i > 0) for (const [x, e] of [[a, 1], [b, -1]] as const) m.facets("smokebox", [P([0.62, p[1]], x), P(p, x), P(q, x), P([0.62, p[1]], x), P(q, x), P([0.62, q[1]], x)], [e, 0, 0]);
  }
  // the round peephole's rim, the lifting eyes on the shoulder
  line(shim, "strap", onSide(shim, s, 1.525), [0, 0, s], ngon(12, 0.12, 0, X(2.82), 1.04).map(([x, y]): Pt => [CYL.x0 + c.x1 - x, y]), 0.02, { closed: true });
  for (const x of [a + 0.14, b - 0.14]) m.rod("strap", [X(x), 1.66, s * 1.25], [X(x), 1.68, s * 1.33], 0.035, 6);
  const drum = (mt: string, y: number, z: number, rows: readonly Pt[], n: number, cap = true) => {
    for (let i = 0; i + 1 < rows.length; i++) m.sweep(mt, "x", ngon(n, rows[i]![0], Math.PI / n, s * z, y), X(rows[i]![1]), ngon(n, rows[i + 1]![0], Math.PI / n, s * z, y), X(rows[i + 1]![1]), cap && i + 2 === rows.length);
  };
  // the chest's stepped covers, the cylinder's domed one with the tail rod's long tube
  drum("smokebox", CHEST, 1.13, [[0.25, 2.38], [0.25, 2.27]], 12, false);
  drum("strap", CHEST, 1.13, [[0.25, 2.271], [0.22, 2.25], [0.12, 2.23], [0.1, 2.1], [0.045, 2.03]], 12);
  drum("smokebox", CHEST, 1.13, [[0.21, 3.26], [0.21, 3.4], [0.1, 3.5], [0.07, 3.66]], 10);
  drum("smokebox", CYL.y, 1.1, [[0.4, 2.38], [0.4, 2.3]], 16, false);
  drum("strap", CYL.y, 1.1, [[0.4, 2.301], [0.37, 2.28], [0.2, 2.26], [0.16, 2.14]], 16);
  drum("fitting", CYL.y, 1.1, [[0.06, 2.15], [0.06, 1.3]], 8);
  drum("smokebox", CYL.y, 1.1, [[0.38, 3.26], [0.38, 3.36], [0.15, 3.44], [0.1, 3.7]], 12);
  // the drain cocks' pipe, the brake hangers behind the drivers
  m.rod("fitting", [X(2.3), 0.34, s * 1.12], [X(3.4), 0.34, s * 1.12], 0.018, 4);
  for (const x of [2.5, 3.14]) m.rod("fitting", [X(x), 0.34, s * 1.12], [X(x), 0.42, s * 1.12], 0.018, 4, false);
  for (const x of COUPLED) m.rod("frame", [X(x + 0.86), 0.24, s * 0.66], [X(x + 0.84), 1.1, s * 0.66], 0.045, 4);
}

function numbers(t: Steam): void {
  t.m.scope("numbers", () => {
    csdNumberPlate(t, { end: 1, x: 1.115 }, 2.62, CSD456_NUMBER, { w: 0.56, h: 0.2 });
    for (const s of [-1, 1]) csdNumberPlate(t, { side: s, x: 10.86, z: CAB.half }, 2.25, CSD456_NUMBER, { w: 0.58, h: 0.2 });
    csdNumberPlate(t, { end: -1, x: BUNKER.over }, 3.62, CSD456_NUMBER, { w: 0.58, h: 0.2 });
  });
  // the front plate stands on two irons off the dished door
  t.m.scope("plate irons", () => { for (const z of [-0.2, 0.2]) t.box("strap", 1.12, 1.24, 2.6, 2.64, z - 0.015, z + 0.015); });
}

/** The rear bogie's inside plate frame, a flat bar low between the wheels. */
function truck(t: Steam): void {
  const [a, b] = TRAIL as [number, number];
  for (const s of [-1, 1]) {
    t.sideFrame("frame", s, a - 0.3, b + 0.3, 0.42, 0.72, 0.6, 0.645);
    t.sideFrame("frame", s, a + 0.55, b - 0.55, 0.24, 0.42, 0.6, 0.64);
  }
  t.box("frame", (a + b) / 2 - 0.35, (a + b) / 2 + 0.35, 0.4, 0.85, -0.59, 0.59);
}

export function csd456Spec(): LocoSpec {
  return {
    title: "CSD 456.0",
    palette: csdPalette("#25272b", {
      // the boiler's lagging is the one sheet that still shines, blue-black
      lagging: { color: "#2e333b", metallic: 0.15, roughness: 0.45 },
      black: { color: "#1f2023", roughness: 0.65 },
      grey: { color: "#2d2f33", roughness: 0.6 },
      smokebox: { color: "#2f2f31", roughness: 0.7 },
      door: { color: "#36373a", roughness: 0.55 },
      strap: { color: "#4a4b4e", roughness: 0.55 },
      // joints and rivet rows catching the light on the black sheets
      seam: { color: "#43464c", roughness: 0.5 },
      beam: { color: "#222326", roughness: 0.6 },
      headMetal: { color: "#3b3936", metallic: 0.2, roughness: 0.6 },
      wheel: { color: "#7d2a25", roughness: 0.7 },
      frame: { color: "#26272a", roughness: 0.75 },
      cast: { color: "#5f6163", roughness: 0.6 },
      plank: { color: "#35312e", roughness: 0.85 },
      coal: { color: "#17181a", roughness: 0.95 },
      coalLump: { color: "#2b2c2f", metallic: 0.1, roughness: 0.6 },
    }),
    heads: [0, LENGTH],
    beams: { front: false, rear: false },
    frame: { x0: 1.2, x1: 10.5, top: 1.43 },
    bogies: [{ x0: 10.6, x1: 13.7, y: 0.5 }],
    ownTruckFrames: true,
    drawOnTruckFrame: truck,
    gear: {
      wheels: [
        { x: LEAD, d: 1.0, spokes: 10 },
        ...COUPLED.map((x) => ({ x, d: 1.625, spokes: 16 })),
        ...TRAIL.map((x) => ({ x, d: 1.0, spokes: 10 })),
      ],
      engines: [{ coupled: [1, 2, 3, 4], main: 3, cylinder: CYL, crank: 0.36, phase: -0.9, valveGear: true, trunnion: { x: 5.25, y: 1.36, foot: 0.42 }, valve: { x: 3.84, y: CHEST } }],
      leanWheels: true, hubCap: "cap", outerFacesOnly: true, ownCylinders: true, mainWeightSpan: 1.1,
      cylinderZ: 1.12, reference: 1, wheelMaterial: "wheel",
      cylinderDressing: dressing,
    },
    number: { text: CSD456_NUMBER },
    extras: (t) => {
      smokebox(t);
      front(t);
      beside(t);
      boiler(t);
      tanks(t);
      cab(t);
      bunker(t);
      beam(t, -1, REAR_BEAM, LENGTH);
      below(t);
      numbers(t);
    },
  };
}

/** The distant model's spec: the kit's plain shapes, which the LOD adapter draws in place of the extras. */
export function csd456LodSpec(): LocoSpec {
  const s = csd456Spec();
  return {
    ...s,
    frame: undefined,
    beams: { y0: 0.86, y1: 1.2, length: [BEAM, LENGTH - REAR_BEAM], half: 1.23 },
    boiler: { x0: DOOR.x, x1: CAB.x0, y: AXIS, r: R, smokebox: BARREL0 - DOOR.x },
    chimney: { x: 2.36, top: 4.63, r: 0.32 },
    domes: [{ x: 5.23, top: 4.55, r: 0.43, len: 1.5 }],
    prisms: [
      { name: "side tanks", x0: TANK.x0, x1: CAB.x1, half: [[1.48, 1.44], [1.48, 2.67]] },
      { name: "bunker", x0: CAB.x1, x1: BUNKER.over, half: [[1.5, 1.44], [1.5, 3.0], [0.95, 3.39], [0.95, 4.3]] },
    ],
    cab: { x0: CAB.x0, x1: CAB.x1, half: [[1.49, 2.6], [1.49, 3.55], [0.74, 4.34]], roofY: CAB.eave, windows: [{ x0: 10.97, x1: 12.28, y0: 2.97, y1: 3.55 }] },
  };
}
