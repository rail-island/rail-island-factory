// The CSD 556.0 "Stokr" (1'E h2, Skoda 1951) as 556.0506 runs with tender 935.2532:
// black lined in red, the long low double chimney, long deflectors hung high and ahead of
// the smokebox, two emblazoned drums behind white-legged hoops on the platform, a white
// ladder and board edge, five coupled axles on red spokes under bare steel rods. Drawn on
// the steam kit's running gear (steamLoco.ts, steamGear.ts); the fittings it shares with
// the CSD 498.1 are csdSteamParts.ts, the tender is csd498Tender.ts with a rear of its own.
//
// No dimensioned drawing of the class is on Commons. Measured on nine photographs of
// 556.0506 (assets/steam-556-0) whose cameras were solved together on the wheels: 14,665 mm
// from the buffers to the joint, lead axle to first driver 2,600, five at 1,650, drivers
// 1,400, leading wheels 900. Across, on the head-on photograph (140 px/m):
//   axles 2.30, 4.90, 6.55, 8.20, 9.85 and 11.50 m; ring 1.45, radius 1.03 about 3.14, door
//   0.85; star at 3.085, plate at 2.567, headlight at 3.695; deflectors 0.61 - 3.05, 2.6 -
//   3.84 m high, 1.49 out at the foot and 1.32 at the crown; chimney 2.02 - 3.07, 0.59 wide;
//   domes 4.45 - 5.5 and 7.3 - 8.3; board 1.84 - 11.9 at 2.335; casing 2.99 - 3.87, 0.43 -
//   1.59 m high; cab 11.9 - 14.62, eave 3.71.
// See docs/models/recognisable-steam.md.
//
// Every length is in metres along the locomotive from its front buffer heads,
// y up from the rail top, z to its right.

import { beamLamp, couplingAndHose, crossReservoir, csdNumberPlate, csdPalette, doorX, grabRail, handWheel, makersPlate, redStar, roundDome, sandBox, skodaRoundel, smokeboxDoor, topHeadlight, wideBuffers, wingedEmblem, onEnd, type SmokeboxDoor } from "./csdSteamParts.ts";
import { csdTender, csdTenderLod, steps, TENDER_END, TENDER_REAR, type CsdTenderOptions } from "./csd498Tender.ts";
import { hoop, line, lying, onSide, panel, pipe, sheet, turned, type Place } from "./fr241pParts.ts";
import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { LocoSpec } from "./steamLoco.ts";
import { mirrored, type Pt, type Steam } from "./steamParts.ts";

export const CSD556_NUMBER = "556.0506";
const TENDER_NUMBER = "935.2532";
const PAINT = "#26282c";

const LEAD = 2.3;
const COUPLED = [4.9, 6.55, 8.2, 9.85, 11.5];
/** The joint to the tender, under the bellows. */
const END = 14.665;

const BEAM = 0.64;
const PLATFORM = 1.235;
/** The running board: from the ladder's head to the cab, its white edge under a red one. */
const BOARD = { x0: 1.84, x1: 11.9, y: 2.335, edge: 0.115, half: 1.5 };

const DOOR: SmokeboxDoor = { x: 1.45, y: 3.14, ring: 1.03, r: 0.85, dish: 0.18, bolts: 16, dogs: 11, dogEnds: true, grab: [0.57, -0.3, 0.17] };
/** Smokebox end, barrel, firebox: (x, axis, radius). */
const BARREL: Array<{ x: number; y: number; r: number }> = [
  { x: 4.08, y: 3.135, r: 1.03 },
  { x: 9.62, y: 3.085, r: 1.03 },
  { x: 11.0, y: 3.045, r: 1.015 },
  { x: 12.1, y: 3.02, r: 1.01 },
];
const N = 24;
const circle = (y: number, r: number): Ring => ngon(N, r, 0, 0, y);

function barrelAt(x: number): { y: number; r: number } {
  if (x <= BARREL[0]!.x) return BARREL[0]!;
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

// --- the front ----------------------------------------------------------------------------------

function smokebox(t: Steam): void {
  const m = t.m;
  smokeboxDoor(t, DOOR);
  m.scope("smokebox", () => {
    hoop(t, "smokebox", DOOR.x + 0.13, circle(DOOR.y, 1.03), BARREL[0]!.x + 0.01, circle(3.135, 1.034));
    // the hatch in the crown behind the chimney, the joint's ring
    t.section("smokebox", 3.34, 3.93, mirrored([[0.46, 3.98], [0.46, 4.09], [0.36, 4.155], [0.2, 4.185]]));
    hoop(t, "strap", 4.04, circle(3.135, 1.045), 4.1, circle(3.135, 1.045), true);
    // the saddle
    t.box("black", 1.65, 3.9, 1.35, 2.3, -0.5, 0.5);
    for (const s of [-1, 1]) {
      // the lagged pipes along its flank, from under the deflector to their unions
      for (const [y, x0, r] of [[3.52, 2.9, 0.03], [3.13, 2.9, 0.018], [2.62, 2.6, 0.03]] as const) {
        const z = (x: number, v: number) => s * (skin(x, v) + 0.045);
        pipe(t, y === 3.13 ? "fitting" : "lag", [[x0, y, z(4, y)], [4.1, y + 0.01, z(4, y)], [4.22, y - 0.05, s * (skin(4.2, y) - 0.02)]], r, r > 0.02 ? 4 : 3);
      }
      if (s > 0) continue;
      // the valve with its two red wheels over the board
      m.rod("fitting", [t.X(2.25), 2.45, s * 0.98], [t.X(2.75), 2.45, s * 0.98], 0.03, 5);
      m.rod("fitting", [t.X(2.52), 2.45, s * 0.98], [t.X(2.52), 2.62, s * 0.98], 0.035, 5);
      for (const x of [2.24, 2.76]) t.box("rodRed", x - 0.012, x + 0.012, 2.38, 2.52, s * 0.98 - 0.07, s * 0.98 + 0.07);
    }
  });
  m.scope("front marks", () => {
    redStar(t, 1, doorX(DOOR, 0) - 0.004, DOOR.y - 0.055, 0, 0.235, "starDark");
    csdNumberPlate(t, { end: 1, x: doorX(DOOR, 0.45) - 0.01 }, 2.567, CSD556_NUMBER, { w: 0.575, h: 0.195 });
  });
  const [lx, ly, lr] = [0.87, 3.695, 0.205];
  topHeadlight(t, 1, lx, ly, 0, lr);
  // its white rim
  line(t, "white", onEnd(t, 1, lx, 0.004), [1, 0, 0], ngon(14, lr * 1.0, 0, 0, ly) as Pt[], 0.028, { closed: true });
  // its cable, hanging in a loop over the door
  pipe(t, "black", [[1.3, 3.98, -0.62], [1.27, 3.7, -0.66], [1.24, 3.36, -0.6], [1.22, 3.16, -0.46], [1.2, 3.2, -0.34], [1.18, 3.42, -0.22], [1.14, 3.5, -0.12]], 0.011, 3);
}

/** The deflectors' section from the foot up: (height, how far out). */
const DEFLECTOR: Pt[] = [[2.58, 1.487], [2.72, 1.487], [3.1, 1.468], [3.49, 1.42], [3.7, 1.37], [3.84, 1.31]];
const DEFLECTOR_REAR = 3.05;
/** The front edge: rounded at the foot, upright, swept back over the top corner. */
const deflectorFront = (y: number): number => (y < 2.72 ? 0.61 + 0.16 * ((2.72 - y) / 0.14) ** 2 : y <= 3.49 ? 0.61 : 0.61 + 0.37 * (1 - Math.sqrt(Math.max(0, 1 - ((y - 3.49) / 0.352) ** 2))));
/** The lower edge climbs to the rear, the upper one falls a little. */
const deflectorFoot = (x: number): number => 2.58 + ((x - 0.77) / (DEFLECTOR_REAR - 0.77)) * 0.13;
const deflectorHead = (x: number): number => 3.84 - ((x - 0.98) / (DEFLECTOR_REAR - 0.98)) * 0.06;

function deflectors(t: Steam): void {
  const m = t.m;
  const zAt = (y: number): number => {
    for (let i = 1; i < DEFLECTOR.length; i++) {
      const [a, b] = [DEFLECTOR[i - 1]!, DEFLECTOR[i]!];
      if (y <= b[0] + 1e-9) return a[1] + ((y - a[0]) / (b[0] - a[0])) * (b[1] - a[1]);
    }
    return DEFLECTOR.at(-1)![1];
  };
  m.scope("smoke deflectors", () => {
    for (const s of [-1, 1]) {
      const at = (off: number): Place => ([x, y]) => [t.X(x), y + (y > 3.3 ? off * (y - 3.3) * 0.7 : 0), s * (zAt(y) + off)];
      const last = DEFLECTOR.length - 2;
      for (let i = 0; i <= last; i++) {
        const [a, b] = [DEFLECTOR[i]!, DEFLECTOR[i + 1]!];
        const o: Pt[] = i === 0
          ? [[deflectorFront(a[0]), a[0]], [DEFLECTOR_REAR, deflectorFoot(DEFLECTOR_REAR)], [DEFLECTOR_REAR, b[0]], [deflectorFront(b[0]), b[0]]]
          : i === last
            ? [[deflectorFront(a[0]), a[0]], [DEFLECTOR_REAR, a[0]], [DEFLECTOR_REAR, deflectorHead(DEFLECTOR_REAR)], [deflectorFront(b[0]), b[0]]]
            : [[deflectorFront(a[0]), a[0]], [DEFLECTOR_REAR, a[0]], [DEFLECTOR_REAR, b[0]], [deflectorFront(b[0]), b[0]]];
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const n: Vec3 = [0, (a[1] - b[1]) / l, (s * (b[0] - a[0])) / l];
        m.slab("paint", o.map(([x, y]): Vec3 => [t.X(x), y, s * zAt(y)]), [0, -n[1] * 0.022, -n[2] * 0.022]);
      }
      // the red line a hand's breadth inside the edge, the roundel
      const g = 0.07;
      const ys = DEFLECTOR.map((p) => p[0]).filter((y) => y > 2.7 && y < 3.72);
      const path: Pt[] = [[0.84, 2.66], [DEFLECTOR_REAR - g, 2.77], ...ys.slice(1).map((y): Pt => [DEFLECTOR_REAR - g, y]), [DEFLECTOR_REAR - g, 3.71], [1.0, 3.76], ...[...ys].reverse().map((y): Pt => [deflectorFront(y) + g, y])];
      line(t, "lining", at(0.006), [0, 0.01, s], path, 0.02, { closed: true });
      skodaRoundel(t, s, 1.84, 3.06, 1.48, 0.175, "gilt");
      // the stays to the smokebox: a pair over the ring in front, one behind, two below
      const stay = (x: number, y: number, x2: number, dy: number, r = 0.016) => m.rod("strap", [t.X(x), y, s * (zAt(y) - 0.014)], [t.X(x2), DOOR.y + dy, s * (Math.sqrt(1.03 ** 2 - dy ** 2) - 0.02)], r, 4, false);
      stay(0.95, 3.78, 1.64, 0.72);
      stay(1.3, 3.66, 1.66, 0.6);
      stay(2.85, 3.74, 2.85, 0.6);
      stay(1.25, 2.7, 1.72, -0.72, 0.028);
    }
  });
}

const CAN = { y0: PLATFORM - 0.01, y1: 2.19, z: 0.855, r: 0.22 };

function front(t: Steam): void {
  const m = t.m;
  m.scope("apron", () => {
    // the grey sheet leaning back from the platform to the saddle, with the dark opening across it
    const p: Array<[number, number, number, number]> = [[1.0, PLATFORM, 0.475, 0.475], [1.07, 1.47, 0.47, 0.47], [1.14, 1.71, 0.465, 0.465], [1.21, 1.93, 0.455, 0.455], [1.36, 2.14, 0.44, 0.38], [1.5, 2.2, 0.38, 0.36]];
    for (let i = 0; i + 1 < p.length; i++) {
      const [a, b] = [p[i]!, p[i + 1]!];
      const w = i === 4 ? b[2] : a[2];
      const dark = i === 1;
      const back = dark ? 0.12 : 0;
      const ring: Ring = [[t.X(a[0] + back), a[1]], [t.X(b[0] + back), b[1]], [t.X(1.64), b[1]], [t.X(1.64), a[1]]];
      m.sweep(dark ? "inside" : "apron", "z", ring, -w, ring, w);
      if (dark) for (const s of [-1, 1]) m.slab("apron", [[t.X(a[0]), a[1], s * w], [t.X(b[0]), b[1], s * w], [t.X(b[0]), b[1], s * 0.4], [t.X(a[0]), a[1], s * 0.4]], [-0.1, 0, 0]);
    }
    t.box("strap", 1.18, 1.21, 1.95, 1.965, -0.42, 0.42);
    t.box("grey", 1.26, 1.3, 2.02, 2.1, -0.06, 0.06);
  });
  m.scope("buffer beam", () => {
    const beam: Ring = ([[-1.1, 0.88], [1.1, 0.88], [1.1, 1.175], [1.075, 1.199], [-1.075, 1.199], [-1.1, 1.175]] as Pt[]).map(([z, y]): [number, number] => [z, y]);
    hoop(t, "beam", BEAM, beam, BEAM + 0.26, beam, true);
    t.box("frame", BEAM + 0.27, 2.6, 0.72, 1.19, -0.52, 0.52);
    const heads: Vec3[] = [];
    for (const z of [-0.56, -0.2, 0.2, 0.56]) for (const y of [0.94, 1.12]) {
      const [X, d] = [t.X(BEAM) + 0.002, 0.02];
      const q: Vec3[] = [[X, y - d, z - d], [X, y - d, z + d], [X, y + d, z + d], [X, y + d, z - d]];
      for (let j = 0; j < 4; j++) heads.push(q[j]!, q[(j + 1) % 4]!, [X + 0.018, y, z]);
    }
    m.facets("beam", heads, [1, 0, 0]);
    wideBuffers(t, 1, BEAM, 0);
    couplingAndHose(t, 1, BEAM);
  });
  m.scope("front platform", () => {
    // the deck, its white-edged wings beside the beam
    t.box("grey", BEAM + 0.05, 1.47, 1.202, PLATFORM, -1.13, 1.13);
    for (const s of [-1, 1]) {
      t.sideBox("grey", s, 0.8, 1.47, 1.202, PLATFORM, 1.13, 1.5);
      t.sideBox("white", s, 0.775, 0.8, 1.165, PLATFORM + 0.004, 1.13, 1.5);
      t.sideBox("white", s, 0.775, 1.32, 1.165, PLATFORM + 0.004, 1.5, 1.52);
      t.sideBox("white", s, 0.775, 0.8, 0.98, 1.165, 1.13, 1.2);
      // the steps under it on their bracket, the guard iron
      for (const [y, a, b] of [[0.93, 1.14, 1.4], [0.53, 1.1, 1.38]] as const) t.sideBox("grey", s, 0.62, 0.92, y, y + 0.04, a, b);
      m.slab("black", [[t.X(0.82), 1.2, s * 0.98], [t.X(0.82), 1.2, s * 1.06], [t.X(0.82), 0.52, s * 1.24], [t.X(0.82), 0.52, s * 1.12]], [-0.03, 0, 0]);
      m.slab("black", [[t.X(0.86), 0.88, s * 0.73], [t.X(1.06), 0.88, s * 0.73], [t.X(1.0), 0.14, s * 0.75], [t.X(0.86), 0.14, s * 0.75]], [0, 0, s * 0.03]);
      // the hoop, its arch red; the marker rod at the corner
      const [z0, z1, R] = [0.535, 0.952, 0.2085];
      const [zc, x, y1] = [(z0 + z1) / 2, 0.73, 1.96];
      const arch = [0, 30, 60, 90, 120, 150, 180].map((d): [number, number, number] => { const k = (d * Math.PI) / 180; return [x, y1 - R + R * Math.sin(k), s * (zc - R * Math.cos(k))]; });
      m.scope("hoop rail", () => {
        for (const z of [z0, z1]) m.rod("white", [t.X(x), PLATFORM - 0.01, s * z], [t.X(x), 1.7, s * z], 0.02, 5, false);
        pipe(t, "rodRed", [[x, 1.7, s * z0], ...arch, [x, 1.7, s * z1]], 0.021, 4);
      });
      m.scope("marker rod", () => { m.rod("rodRed", [t.X(0.83), PLATFORM - 0.01, s * 1.45], [t.X(0.83), 1.93, s * 1.45], 0.022, 5); });
      beamLamp(t, 1, 0.64, 1.455, s * 0.74, PLATFORM);
    }
  });
  m.scope("front ladder", () => {
    // four treads between flat stiles, the outer one white, a landing at the head
    const [a, b]: [Pt, Pt] = [[1.23, 1.24], [1.79, 2.32]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const [nx, ny] = [((b[1] - a[1]) / l) * 0.05, (-(b[0] - a[0]) / l) * 0.05];
    for (const s of [-1, 1]) {
      for (const [z, mt] of [[1.09, "black"], [1.5, "white"]] as const) m.slab(mt, ([[a[0] - nx, a[1]], [a[0] + nx, a[1]], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny]] as Pt[]).map(([x, y]): Vec3 => [t.X(x), y, s * z]), [0, 0, -s * 0.02]);
      for (let i = 1; i <= 4; i++) {
        const k = i * 0.218;
        const [x, y] = [a[0] + k * (b[0] - a[0]), a[1] + k * (b[1] - a[1])];
        t.sideBox("strap", s, x - 0.08, x + 0.07, y - 0.012, y + 0.012, 1.072, 1.48);
      }
      t.sideBox("black", s, 1.7, 1.86, 2.275, 2.3, 1.05, 1.47);
    }
  });
  m.scope("platform drums", () => {
    // on the right a standing drum, on the left the curved shield before the compressor: gilt bands and the winged emblem on both
    const drum = (s: number, xc: number, r: number) => {
      const [zc, n] = [s * CAN.z, 12];
      const c = (k: number): Ring => ngon(n, r + k, 0, t.X(xc), zc);
      m.loft("drum", c(0), CAN.y0, c(0), CAN.y1, true);
      for (const [y, h] of [[2.01, 0.035], [1.745, 0.018]] as const) for (let i = 0; i < n; i++) {
        const [p, q] = [c(0.005)[i]!, c(0.005)[(i + 1) % n]!];
        const N3: Vec3 = [p[0] + q[0] - 2 * t.X(xc), 0, p[1] + q[1] - 2 * zc];
        if (N3[0] < -0.12) continue;
        m.facets("gilt", [[p[0], y - h / 2, p[1]], [q[0], y - h / 2, q[1]], [q[0], y + h / 2, q[1]], [p[0], y - h / 2, p[1]], [q[0], y + h / 2, q[1]], [p[0], y + h / 2, p[1]]], N3);
      }
      wingedEmblem(t, 1, (z) => xc - Math.sqrt(Math.max(0, (r + 0.006) ** 2 - (z - zc) ** 2)), 1.89, zc, 0.4);
    };
    drum(1, 1.22, CAN.r);
    drum(-1, 1.04, 0.24);
    // the shield's sloping top sheet
    m.slab("apron", [[t.X(0.8), 2.03, -0.64], [t.X(0.8), 2.03, -1.07], [t.X(1.0), 2.215, -1.1], [t.X(1.0), 2.215, -0.61]], [-0.012, 0.014, 0]);
    pipe(t, "fitting", [[1.22, 2.18, 0.86], [1.22, 2.32, 0.86], [1.4, 2.36, 0.9], [1.7, 2.3, 0.98]], 0.03, 4);
  });
  m.scope("compressor", () => {
    // left: the steam cylinder over the twin ribbed air cylinders
    for (const [mt, x, y0, y1, r] of [["grey", 1.62, 1.7, 2.1, 0.16], ["black", 1.62, 2.1, 2.2, 0.09], ["fitting", 1.62, 1.6, 1.7, 0.06]] as const) m.rod(mt, [t.X(x), y0, -1.12], [t.X(x), y1, -1.12], r, r > 0.1 ? 10 : 6);
    t.sideBox("fitting", -1, 1.3, 1.8, 1.55, 1.61, 0.98, 1.28);
    t.sideBox("fitting", -1, 1.24, 1.84, 1.05, 1.13, 0.96, 1.3);
    for (const x of [1.4, 1.67]) m.rod("black", [t.X(x), 1.12, -1.13], [t.X(x), 1.56, -1.13], 0.1, 6, false);
    for (let i = 0; i < 5; i++) t.sideBox("strap", -1, 1.27, 1.8, 1.165 + i * 0.08, 1.195 + i * 0.08, 1.0, 1.26);
    crossReservoir(t, "black", 1.38, 0.555, 0.265, 1.1);
    for (const s of [-1, 1]) {
      t.sideBox("grey", s, 1.78, 2.2, 0.66, 0.695, 1.26, 1.47);
      m.slab("black", [[t.X(1.95), 1.2, s * 1.0], [t.X(2.02), 1.2, s * 1.0], [t.X(2.02), 0.68, s * 1.3], [t.X(1.95), 0.68, s * 1.3]], [0, -0.03, -s * 0.03]);
    }
  });
}

// --- the boiler and what stands on it -----------------------------------------------------------

function boiler(t: Steam): void {
  const m = t.m;
  m.scope("boiler", () => { for (let i = 0; i + 1 < BARREL.length; i++) hoop(t, "paint", BARREL[i]!.x, circle(BARREL[i]!.y, BARREL[i]!.r), BARREL[i + 1]!.x, circle(BARREL[i + 1]!.y, BARREL[i + 1]!.r)); });
  m.scope("boiler bands", () => {
    // thin red lines each side of the lagging's five joints
    for (const x of [4.22, 5.58, 5.76, 6.97, 7.13, 8.36, 8.51, 9.48, 9.63]) {
      const b = barrelAt(x);
      const r = circle(b.y, b.r + 0.006);
      for (let i = 0; i < N; i++) {
        const a = -((i + 0.5) / N) * Math.PI * 2;
        if (Math.sin(a) < -0.6) continue;
        const [p, q] = [r[i]!, r[(i + 1) % N]!];
        const [X0, X1] = [t.X(x - 0.008), t.X(x + 0.008)];
        m.facets("lining", [[X0, p[1], p[0]], [X0, q[1], q[0]], [X1, q[1], q[0]], [X0, p[1], p[0]], [X1, q[1], q[0]], [X1, p[1], p[0]]], [0, Math.sin(a), Math.cos(a)]);
      }
    }
  });
  m.scope("firebox", () => {
    // its flanks run straight down through the board, the throat cut back; the ashpan's side below
    const ring = (o: Pt[]): Ring => o.map(([x, y]): [number, number] => [t.X(x), y]);
    const [hi, lo] = [ring([[9.62, 3.05], [9.98, 2.4], [11.95, 2.4], [11.95, 3.05]]), ring([[9.98, 2.4], [10.42, 1.62], [10.7, 1.42], [11.62, 1.42], [11.62, 2.4]])];
    m.sweep("paint", "z", hi, -1.022, hi, 1.022);
    m.sweep("black", "z", lo, -1.0, lo, 1.0);
    for (const s of [-1, 1]) {
      // the wash-out plugs along the crown, the round mud doors over the board
      for (const x of [9.42, 9.9, 10.36, 10.82, 11.3]) {
        const b = barrelAt(x);
        const a = (39 * Math.PI) / 180;
        const P = (r: number): Vec3 => [t.X(x), b.y + (b.r + r) * Math.sin(a), s * (b.r + r) * Math.cos(a)];
        const q = [0, 1, 2, 3, 4, 5].map((i): Vec3 => { const k = (i * Math.PI) / 3; const e = 0.1 * Math.sin(k); const p = P(0.004); return [p[0] + 0.1 * Math.cos(k), p[1] + e * Math.cos(a), p[2] - s * e * Math.sin(a)]; });
        m.facets("strap", q.flatMap((p, i) => [p, q[(i + 1) % 6]!, P(0.055)]), [0, Math.sin(a), s * Math.cos(a)]);
      }
      for (const [x, y] of [[10.93, 2.5], [11.5, 2.75]] as const) sheet(t, "strap", onSide(t, s, 1.026), ngon(8, 0.08, 0, x, y) as Pt[], [0, 0, s]);
      sheet(t, "strap", onSide(t, s, 1.004), ngon(8, 0.09, 0, 10.5, 1.76) as Pt[], [0, 0, s]);
    }
  });
  m.scope("chimney", () => {
    // the double Kylchap's long oval, its flat lip
    const [x, len] = [2.545, 0.46];
    m.emit("smoke", [t.X(x), 4.49, 0], 0.26);
    turned(t, "smokebox", x, 0, [[0.29, 4.05], [0.255, 4.16], [0.25, 4.38], [0.295, 4.41], [0.295, 4.455], [0.26, 4.49]], 14, len);
    for (const e of [-1, 1]) sheet(t, "inside", ([u, v]) => [t.X(x) + e * 0.23 + u, 4.493, v], ngon(8, 0.2, 0, 0, 0) as Pt[], [0, 1, 0]);
  });
  m.scope("domes", () => {
    m.scope("feed dome", () => roundDome(t, "paint", 4.98, 4.08, 4.38, 0.53));
    m.scope("steam dome", () => roundDome(t, "paint", 7.82, 4.05, 4.35, 0.52));
  });
  sandBox(t, "paint", { x0: 5.9, x1: 6.95, foot: 3.93, top: 4.36, half: 0.6, feet: [4.78, 6.2, 6.98, 7.16, 8.0, 8.75, 9.05], down: 2.48, skin, pipe: "black" });
  m.scope("mountings", () => {
    const z = (x: number, y: number, off = 0.05) => skin(x, y) + off;
    for (const s of [-1, 1]) {
      // the feed valve on the dome with its red lever, the lagged pipe down the flank
      t.sideBox("fitting", s, 5.05, 5.28, 4.02, 4.28, 0.36, 0.58);
      m.rod("rodRed", [t.X(4.98), 4.2, s * 0.6], [t.X(4.92), 4.42, s * 0.62], 0.02, 4);
      pipe(t, "lag", [[5.2, 4.08, s * 0.58], [5.28, 3.8, s * z(5.3, 3.8, 0.07)], [5.32, 3.45, s * z(5.3, 3.45, 0.07)], [5.3, 2.72, s * z(5.3, 2.72, 0.07)], [5.38, 2.4, s * 1.12]], 0.052, 5);
      // the round cover beside it, the small canister, the footrail and its stands
      m.rod("strap", [t.X(4.95), 3.43, s * z(4.95, 3.43, -0.02)], [t.X(4.95), 3.45, s * z(4.95, 3.43, 0.03)], 0.1, 8);
      m.rod("strap", [t.X(4.57), 2.66, s * 1.13], [t.X(4.57), 2.98, s * 1.13], 0.12, 8);
      pipe(t, "fitting", [[4.57, 2.95, s * 1.13], [4.45, 3.02, s * 1.12], [4.3, 3.0, s * 1.09], [3.6, 2.92, s * 1.06]], 0.022, 4);
      t.sideBox("black", s, 5.36, 6.86, 3.44, 3.475, 1.05, 1.17);
      for (const x of [5.45, 6.78]) t.sideBox("black", s, x, x + 0.05, 3.26, 3.44, 1.0, 1.06);
      // the pipe back from the steam dome's valve, the thin run along the firebox
      if (s > 0) continue;
      t.sideBox("fitting", s, 8.02, 8.2, 4.02, 4.14, 0.4, 0.62);
      pipe(t, "fitting", [[8.15, 4.08, s * 0.6], [9.0, 3.88, s * 0.76], [10.9, 3.8, s * 0.76]], 0.02, 3);
      pipe(t, "black", [[9.6, 3.1, s * 1.05], [11.86, 3.0, s * 1.06]], 0.018, 3);
    }
    // two safety valves side by side, the whistle on the left
    for (const v of [-0.13, 0.13]) turned(t, "fitting", 9.21, v, [[0.14, 4.0], [0.1, 4.23], [0.1, 4.33], [0.05, 4.38]], 7);
    turned(t, "fitting", 10.7, -0.5, [[0.045, 3.86], [0.045, 4.1], [0.075, 4.12], [0.06, 4.36]], 6);
    // the whistle's lagged elbow down to its valve
    pipe(t, "lag", [[10.7, 3.98, -0.55], [10.6, 3.82, -0.76], [10.4, 3.66, -0.92], [10.36, 3.2, -1.06]], 0.045, 4);
    // right: the lagged pipe down before the cab
    pipe(t, "lag", [[11.2, 3.86, 0.62], [11.26, 3.6, z(11.2, 3.6)], [11.26, 3.02, 1.07], [11.26, 1.3, 1.09], [11.4, 1.05, 1.12], [12.4, 0.95, 1.14]], 0.045, 4);
  });
  m.scope("handrails", () => {
    const rail = (s: number, x0: number, x1: number, y: number, posts: readonly number[]) => {
      m.rod("fitting", [t.X(x0), y, s * (skin(x0, y) + 0.08)], [t.X(x1), y, s * (skin(x1, y) + 0.08)], 0.018, 5);
      for (const x of posts) m.rod("fitting", [t.X(x), y, s * (skin(x, y) - 0.03)], [t.X(x), y, s * (skin(x, y) + 0.076)], 0.015, 3, false);
    };
    for (const s of [-1, 1]) rail(s, 7.4, 11.7, 3.61, [7.45, 8.9, 10.3, 11.6]);
  });
  m.scope("cab hood", () => {
    // the hood over the firebox before the cab, its slanting nose
    const sec = (k: number, d: number): Pt[] => mirrored([[0.78 - d, 3.6], [0.74 - d, 4.02 * k + 3.7 * (1 - k)], [0.56 - d, 4.24 * k + 3.8 * (1 - k)], [0.3 - d * 0.5, 4.3 * k + 3.86 * (1 - k)]]);
    hoop(t, "paint", 10.8, sec(0.35, 0.12), 11.06, sec(1, 0), true);
    hoop(t, "paint", 11.06, sec(1, 0), 12.0, sec(1, 0));
  });
  m.scope("firebox ladder", () => {
    const P = (y: number): number => -(skin(11.4, y) + 0.06);
    const ys = [2.36, 2.9, 3.35, 3.65];
    for (const x of [11.24, 11.55]) for (let i = 0; i + 1 < ys.length; i++) m.rod("black", [t.X(x), ys[i]!, P(ys[i]!)], [t.X(x), ys[i + 1]!, P(ys[i + 1]!)], 0.017, 4, false);
    for (const y of [2.62, 2.9, 3.18, 3.46]) m.rod("black", [t.X(11.24), y, P(y)], [t.X(11.55), y, P(y)], 0.013, 4, false);
  });
}

function board(t: Steam): void {
  const m = t.m;
  m.scope("running board", () => {
    for (const s of [-1, 1]) {
      t.sideBox("black", s, BOARD.x0, BOARD.x1, BOARD.y - 0.04, BOARD.y - 0.004, 0.8, BOARD.half - 0.01);
      // the sheet sloping from the lagging down to it
      m.slab("paint", [[t.X(4.15), 2.52, s * 0.86], [t.X(9.9), 2.5, s * 0.86], [t.X(9.9), BOARD.y - 0.01, s * 1.16], [t.X(4.15), BOARD.y - 0.01, s * 1.16]], [0, -0.02, -s * 0.02]);
      for (const x of [3.9, 8.05, 9.9]) t.sideBox("black", s, x, x + 0.05, BOARD.y - 0.16, BOARD.y - 0.04, 0.6, 1.4);
      for (const x of [2.05, 7.35, 11.2]) t.sideBox("rodRed", s, x, x + 0.13, BOARD.y - 0.27, BOARD.y - BOARD.edge - 0.002, 1.24, 1.27);
    }
  });
  m.scope("white edge", () => {
    for (const s of [-1, 1]) {
      t.sideBox("white", s, BOARD.x0, BOARD.x1, BOARD.y - BOARD.edge, BOARD.y - 0.022, BOARD.half - 0.01, BOARD.half + 0.012);
      t.sideBox("lining", s, BOARD.x0, BOARD.x1, BOARD.y - 0.022, BOARD.y + 0.002, BOARD.half - 0.01, BOARD.half + 0.012);
    }
  });
  m.scope("frames", () => {
    t.box("frame", 4.0, 11.9, 0.62, 1.52, -0.5, 0.5);
    t.box("frame", 11.9, 14.4, 0.85, 1.5, -0.6, 0.6);
    // the stays up to the boiler, the ash pan's dark middle
    t.box("frame", 4.05, 6.5, 1.5, 2.25, -0.3, 0.3);
    t.box("frame", 9.3, 10.2, 1.5, 2.25, -0.4, 0.4);
    t.box("frame", 7.3, 7.42, 1.5, 2.2, -0.62, 0.62);
  });
  m.scope("air reservoirs", () => {
    // two drums across the frame between the drivers, a long one along the left side
    for (const x of [6.83, 7.89]) {
      crossReservoir(t, "drum", x, 1.765, 0.225, 1.12);
      t.box("fitting", x - 0.08, x + 0.08, 1.7, 1.78, -1.135, 1.135);
      t.box("frame", x - 0.12, x + 0.12, 1.5, 1.6, -0.9, 0.9);
    }
    lying(t, "drum", -1.17, 1.985, [[0.14, 8.13], [0.212, 8.19], [0.212, 9.06], [0.14, 9.12]], 10);
    for (const x of [8.3, 8.95]) t.sideBox("fitting", -1, x, x + 0.05, 1.9, 2.3, 1.12, 1.2);
    // the springs over the driving boxes, seen between the wheels
    for (const x of [7.375, 9.025, 10.675]) t.box("strap", x - 0.42, x + 0.42, 1.525, 1.57, -0.64, 0.64);
  });
  m.scope("motion girder", () => {
    for (const s of [-1, 1]) {
      // the box girder from the cylinder to the link's stand, the stand down to the foot plank
      t.sideBox("black", s, 4.12, 5.76, 1.6, 1.79, 0.98, 1.1);
      t.sideBox("black", s, 5.76, 5.86, 0.56, 2.18, 1.235, 1.33);
      t.sideBox("black", s, 5.76, 5.86, 1.98, 2.29, 0.62, 1.235);
      t.sideBox("grey", s, 5.36, 6.05, 0.53, 0.565, 1.22, 1.46);
      // the two guide bars over the crosshead
      t.sideBox("rod", s, 4.12, 5.76, 1.075, 1.155, 1.06, 1.14);
      t.sideBox("rod", s, 4.12, 5.76, 0.925, 0.96, 1.03, 1.17);
      // the lubricator with its red handle and wheel, the lifting arm and the hanger of the radius rod
      t.sideBox("fitting", s, 4.96, 5.24, 1.81, 2.12, 0.98, 1.2);
      t.sideBox("rodRed", s, 5.07, 5.12, 1.86, 2.02, 1.2, 1.225);
      if (s < 0) handWheel(t, s, 5.56, 1.9, 1.28, 0.1);
      t.cylZ("fitting", 6.08, 2.075, s * 0.6, s * 1.31, 0.085, 8);
      panel(t, "strap", s, [[6.05, 2.12], [6.1, 2.0], [6.32, 2.14], [6.58, 2.13], [6.6, 2.22], [6.3, 2.235]], 1.3, 0.035);
      panel(t, "rod", s, [[6.5, 1.46], [6.6, 1.46], [6.605, 2.17], [6.505, 2.17]], 1.262, 0.03);
      for (const y of [1.5, 2.16]) t.cylZ("steel", 6.552, y, s * 1.29, s * 1.31, 0.045, 6);
      t.sideBox("rod", s, 6.24, 6.55, 1.485, 1.545, 1.2, 1.23);
    }
    m.rod("fitting", [t.X(6.1), 2.17, -1.34], [t.X(11.6), 2.13, -1.34], 0.022, 4);
    m.rod("fitting", [t.X(4.4), 2.2, 1.38], [t.X(11.0), 2.16, 1.38], 0.018, 4);
    // what fills the left side between board and motion: the distributor's box with its pipes, a red wheel by the ashpan
    t.sideBox("fitting", -1, 9.3, 9.62, 1.86, 2.06, 0.9, 1.15);
    handWheel(t, -1, 10.22, 1.66, 1.2, 0.1);
  });
  m.scope("exhaust injector pipes", () => {
    // left: the thick lagged pipe swinging down over the last driver, a thin one from under the board into it
    pipe(t, "dust", [[9.7, 1.95, -1.06], [10.02, 1.62, -1.16], [10.4, 1.36, -1.22], [10.9, 1.24, -1.22], [11.38, 1.19, -1.22], [11.62, 1.08, -1.22], [11.9, 0.85, -1.2], [12.12, 0.775, -1.18], [12.5, 0.76, -1.16]], 0.1, 6);
    m.rod("fitting", [t.X(11.0), 1.23, -1.22], [t.X(11.05), 1.225, -1.22], 0.125, 8);
    pipe(t, "lag", [[10.1, 2.05, -1.18], [11.15, 2.04, -1.2], [11.33, 1.9, -1.2], [11.35, 1.38, -1.26], [11.5, 1.2, -1.3], [12.5, 0.95, -1.18]], 0.042, 5);
  });
}

// --- the cab ------------------------------------------------------------------------------------

const CAB = { x0: 11.9, x1: 14.62, foot: 1.76, half: 1.49, sill: 3.0, eave: 3.71 };
/** Where the front wall meets the firebox: it leans back a hair, as its window's frame stands on it. */
const WALL = { x: 11.86, z: 0.86 };
const EAVE_Z = 1.38;
const sideAt = (y: number): number => CAB.half - (Math.max(0, y - CAB.sill) / (CAB.eave - CAB.sill)) * (CAB.half - EAVE_Z);
/** The roof's right half from the eave to the crown, and how far forward its front edge reaches at each point. */
const ROOF: Pt[] = [[1.42, 3.695], [1.08, 4.0], [0.7, 4.22], [0.34, 4.31], [0, 4.33]];
const ROOF_FRONT = [11.86, 11.82, 11.8, 11.78, 11.78];

function cab(t: Steam): void {
  const m = t.m;
  const T = 0.03;
  const DOOR_X = 13.65;
  const on = (s: number, off: number): Place => ([x, y]) => [t.X(x), y, s * (sideAt(y) + off)];
  /** On the front wall: k from the side (0) to the firebox (1). */
  const wall = (s: number, off: number): Place => ([k, y]) => [t.X(CAB.x0 + k * (WALL.x - CAB.x0)) + off, y, s * (sideAt(y) + k * (WALL.z - sideAt(y)) + off * 0.6)];
  m.scope("cab", () => {
    m.scope("sheets", () => {
      for (const s of [-1, 1]) {
        // the panel below the sill, the door side set back, the window posts leaning in above
        panel(t, "paint", s, [[CAB.x0, CAB.foot], [DOOR_X, CAB.foot], [DOOR_X, CAB.sill], [CAB.x0, CAB.sill]], CAB.half, T);
        panel(t, "paint", s, [[DOOR_X, CAB.foot], [CAB.x1, CAB.foot], [CAB.x1, CAB.sill], [DOOR_X, CAB.sill]], CAB.half - 0.02, T - 0.01);
        m.slab("paint", ([[CAB.x0, CAB.sill], [CAB.x1, CAB.sill], [CAB.x1, CAB.eave], [CAB.x0, CAB.eave]] as Pt[]).map(on(s, 0)), [0, 0, -s * T]);
        const n: Vec3 = [1, 0, s * 0.6];
        for (const [y0, y1] of [[1.7, CAB.sill], [CAB.sill, 3.92]] as Pt[]) {
          sheet(t, "paint", wall(s, 0), [[0, y0], [1, y0], [1, y1], [0, Math.min(y1, CAB.eave)]], n);
          sheet(t, "inside", wall(s, -0.025), [[0, y0], [1, y0], [1, y1], [0, Math.min(y1, CAB.eave)]], [-1, 0, -s * 0.6]);
        }
        // the gusset from the hood back to the cab's corner, over the boiler's shoulder
        m.slab("paint", [[t.X(11.88), 3.74, s * 1.37], [t.X(11.5), 3.74, s * 0.84], [t.X(11.88), 3.2, s * 1.44]], [-0.015, 0, -s * 0.015]);
        // its window
        const g: Pt[] = [[0.22, 3.14], [0.74, 3.2], [0.74, 3.56], [0.22, 3.5]];
        m.slab("fitting", ([[0.16, 3.1], [0.8, 3.16], [0.8, 3.61], [0.16, 3.55]] as Pt[]).map(wall(s, 0.02)), [-0.03, 0, -s * 0.02]);
        m.slab("glass", g.map(wall(s, 0.026)), [-0.01, 0, -s * 0.006]);
        m.slab("glass", g.map(wall(s, -0.04)), [0.01, 0, s * 0.006]);
        // the white strip along the foot, forward of the door
        t.sideBox("white", s, CAB.x0 - 0.01, DOOR_X, 1.665, CAB.foot, CAB.half - 0.03, CAB.half + 0.012);
        t.sideBox("grey", s, DOOR_X, CAB.x1, 1.69, CAB.foot, CAB.half - 0.05, CAB.half - 0.012);
      }
      t.box("black", 11.92, 14.62, 1.7, 1.75, -1.42, 1.42);
      for (const s of [-1, 1]) m.slab("black", [[t.X(11.94), 1.694, s * 0.8], [t.X(11.94), 1.694, s * 1.455], [t.X(CAB.x0), 1.694, s * 1.455], [t.X(WALL.x), 1.694, s * 0.86], [t.X(WALL.x), 1.694, s * 0.8]], [0, 0.03, 0]);
    });
    m.scope("roof", () => {
      const last = ROOF.length - 1;
      const [end, th] = [14.655, 0.03];
      for (const s of [-1, 1]) for (let i = 0; i < last; i++) {
        const [a, b] = [ROOF[i]!, ROOF[i + 1]!];
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const n: Pt = [(b[1] - a[1]) / l, (a[0] - b[0]) / l];
        const P = (p: Pt, x: number, d: number): Vec3 => [t.X(x), p[1] - n[1] * d, s * (p[0] - n[0] * d)];
        const [f0, f1] = [ROOF_FRONT[i]!, ROOF_FRONT[i + 1]!];
        m.facets("roof", [P(a, f0, 0), P(a, end, 0), P(b, end, 0), P(a, f0, 0), P(b, end, 0), P(b, f1, 0)], [0, n[1], s * n[0]]);
        m.facets("inside", [P(a, f0, th), P(a, end, th), P(b, end, th), P(a, f0, th), P(b, end, th), P(b, f1, th)], [0, -n[1], -s * n[0]]);
        m.facets("roof", [P(a, end, 0), P(b, end, 0), P(b, end, th), P(a, end, 0), P(b, end, th), P(a, end, th)], [-1, 0, 0]);
        m.facets("roof", [P(a, f0, 0), P(b, f1, 0), P(b, f1, th), P(a, f0, 0), P(b, f1, th), P(a, f0, th)], [1, 0, s * 0.3]);
        // the front under the roof's edge, slanting down to the firebox beside the hood
        if (i < 3) {
          const foot = (k: number): Vec3 => [t.X([11.9, 11.88, 11.88, 11.88][k]!), [3.71, 3.6, 3.6, 3.9][k]!, s * [1.37, 0.9, 0.68, 0.3][k]!];
          const [p, q, u, v] = [P(a, f0 + 0.02, th), P(b, f1 + 0.02, th), foot(i), foot(i + 1)];
          m.facets("paint", [p, u, v, p, v, q], [1, 0.4, s * 0.4]);
          m.facets("inside", [p, u, v, p, v, q], [-1, -0.4, -s * 0.4]);
        }
      }
      for (const s of [-1, 1]) {
        m.slab("roof", [[t.X(ROOF_FRONT[0]!), 3.665, s * 1.425], [t.X(14.655), 3.665, s * 1.425], [t.X(14.655), 3.71, s * 1.415], [t.X(ROOF_FRONT[0]!), 3.71, s * 1.415]], [0, 0, -s * 0.03]);
        // the two skylights with their flaps in each slope
        const at = (off: number): Place => ([x, k]) => { const [a, b] = [ROOF[1]!, ROOF[2]!]; return [t.X(x), a[1] + k * (b[1] - a[1]) + off * 0.866, s * (a[0] + k * (b[0] - a[0]) + off * 0.5)]; };
        for (const [a, b] of [[11.97, 12.67], [12.88, 13.58]] as const) {
          m.slab("fitting", ([[a, 0.08], [b, 0.08], [b, 0.9], [a, 0.9]] as Pt[]).map(at(0.02)), [0, -0.03, -s * 0.02]);
          for (const [u, v] of [[a + 0.04, (a + b) / 2 - 0.02], [(a + b) / 2 + 0.02, b - 0.04]] as const) sheet(t, "glass", at(0.024), [[u, 0.16], [v, 0.16], [v, 0.82], [u, 0.82]], [0, 0.866, s * 0.5]);
        }
      }
      t.box("fitting", 12.5, 13.2, 4.3, 4.37, -0.28, 0.28);
      t.section("black", 14.3, 14.63, mirrored([[0.6, 4.12], [0.6, 4.27], [0.42, 4.37]]));
    });
    m.scope("backhead", () => {
      const x = 12.4;
      const wallSec = mirrored([[1.43, 1.78], [1.43, 3.0], [1.33, 3.66], [1.03, 3.96], [0.6, 4.2], [0, 4.27]]);
      t.section("inside", 12.12, 12.14, wallSec);
      t.section("black", 12.13, x, mirrored([[0.85, 1.77], [0.98, 2.6], [0.93, 3.4], [0.66, 3.8], [0.3, 3.92]]));
      for (const z of [-0.35, 0.35]) sheet(t, "white", ([u, v]) => [t.X(x + 0.01), v, u], ngon(8, 0.09, 0, z, 3.45) as Pt[], [-1, 0, 0]);
      t.box("steel", x + 0.03, x + 0.06, 3.05, 3.09, -0.4, 0.4);
      t.section("inside", 14.56, 14.6, wallSec);
    });
    m.scope("side windows", () => {
      for (const s of [-1, 1]) {
        const pane = (a: number, b: number, y0: number, y1: number) => {
          line(t, "black", on(s, 0.004), [0, 0, s], [[a, y0], [b, y0], [b, y1], [a, y1]], 0.036, { closed: true });
          sheet(t, "glass", on(s, 0.006), [[a, y0], [b, y0], [b, y1], [a, y1]], [0, 0, s]);
          sheet(t, "glass", on(s, -T - 0.004), [[a, y0], [b, y0], [b, y1], [a, y1]], [0, 0, -s]);
        };
        pane(12.0, 12.68, 3.07, 3.64);
        pane(12.86, 13.56, 3.07, 3.64);
        pane(13.74, 13.98, 3.03, 3.52);
        t.sideBox("black", s, 12.755, 12.785, 3.02, 3.66, 1.36, 1.51);
        t.sideBox("black", s, CAB.x0, DOOR_X, 2.985, 3.012, CAB.half - 0.01, CAB.half + 0.04);
      }
    });
    m.scope("cab lining", () => {
      for (const s of [-1, 1]) {
        const at = onSide(t, s, CAB.half + 0.005);
        const back = onSide(t, s, CAB.half - 0.014);
        // the slot under the windows with its red bar, the red frame round the panel
        sheet(t, "inside", at, [[11.98, 2.765], [13.57, 2.765], [13.57, 2.885], [11.98, 2.885]], [0, 0, s]);
        t.sideBox("rodRed", s, 11.98, 13.57, 2.8, 2.822, CAB.half, CAB.half + 0.015);
        line(t, "lining", at, [0, 0, s], [[11.96, 1.84], [13.58, 1.84], [13.58, 2.7], [11.96, 2.7]], 0.02, { closed: true });
        // the lion's shield over the number, the blue line under it
        t.sideBox("plateFrame", s, 12.68, 12.83, 2.4, 2.58, CAB.half, CAB.half + 0.012);
        sheet(t, "plate", onSide(t, s, CAB.half + 0.016), [[12.695, 2.415], [12.815, 2.415], [12.815, 2.565], [12.695, 2.565]], [0, 0, s]);
        line(t, "plateFrame", onSide(t, s, CAB.half + 0.02), [0, 0, s], [[12.72, 2.44], [12.76, 2.5], [12.735, 2.54], [12.79, 2.53], [12.77, 2.47], [12.8, 2.44]], 0.018);
        sheet(t, "blueLine", at, [[12.48, 1.97], [13.05, 1.97], [13.05, 1.998], [12.48, 1.998]], [0, 0, s]);
        // the door and the strip behind it, framed in red; the long red grab rails
        line(t, "lining", back, [0, 0, s], [[13.74, 1.9], [14.08, 1.9], [14.08, 2.86], [13.74, 2.86]], 0.016, { closed: true });
        line(t, "lining", on(s, 0.005), [0, 0, s], [[14.3, 3.01], [14.3, 3.6], [14.54, 3.6], [14.54, 3.01]], 0.016);
        line(t, "lining", back, [0, 0, s], [[14.3, 2.98], [14.3, 1.9], [14.54, 1.9], [14.54, 2.98]], 0.016);
        line(t, "black", back, [0, 0, s], [[13.68, 1.82], [14.14, 1.82], [14.14, 2.97], [13.68, 2.97]], 0.014, { closed: true });
        for (const x of [13.7, 14.21]) grabRail(t, "rodRed", [x, 1.98, s * (CAB.half + 0.04)], [x, 2.9, s * (CAB.half + 0.04)], [0, 0, -s * 0.07], 0.02);
      }
    });
    m.scope("bellows", () => {
      const b = (k: number): Ring => mirrored([[1.2 * k, 1.8], [1.2 * k, 3.5], [0.95 * k, 3.92], [0.5 * k, 4.08]]);
      t.section("inside", 14.61, END - 0.005, b(1));
    });
  });
  m.scope("under the cab", () => {
    for (const s of [-1, 1]) {
      // the red-edged footboard below the cab on its frame, climbing to the board
      t.sideBox("black", s, 11.46, DOOR_X, 1.47, 1.5, 1.1, 1.48);
      t.sideBox("rodRed", s, 11.46, DOOR_X, 1.465, 1.51, 1.48, 1.5);
      for (const x of [11.46, 11.86]) t.sideBox("black", s, x, x + 0.03, 1.5, BOARD.y - BOARD.edge, 1.44, 1.475);
      for (const y of [1.79, 2.04]) t.sideBox("black", s, 11.49, 11.86, y, y + 0.025, 1.43, 1.47);
      // the steps at the door on their hanger plates
      for (const x of [13.66, 14.24]) t.sideBox("black", s, x, x + 0.03, 0.47, 1.7, 1.2, 1.44);
      for (const y of [0.46, 0.81, 1.14]) t.sideBox("grey", s, 13.62, 14.31, y, y + 0.035, 1.18, 1.46);
      // the injector, its pipes and valves
      lying(t, "fitting", s * 1.17, 0.78, [[0.12, 12.46], [0.13, 12.8], [0.08, 12.82], [0.08, 13.0], [0.12, 13.02], [0.1, 13.3]], 7);
      if (s > 0) continue;
      m.rod("fitting", [t.X(12.94), 0.62, s * 1.17], [t.X(12.94), 1.42, s * 1.17], 0.05, 5);
      pipe(t, "fitting", [[13.12, 0.85, s * 1.2], [13.1, 1.48, s * 1.22]], 0.026, 4);
      pipe(t, "lag", [[12.94, 0.66, s * 1.17], [12.96, 0.42, s * 1.17], [13.1, 0.36, s * 1.17], [13.6, 0.36, s * 1.17]], 0.048, 4);
    }
    t.box("frame", 14.2, END, 0.86, 1.06, -0.25, 0.25);
    t.box("frame", 11.95, 14.5, 1.22, 1.69, -1.05, 1.05);
  });
}

// --- cylinders, motion, truck -------------------------------------------------------------------

/** The kit's cylinder reaches to the gland, so that its crosshead runs where the photographs have it. */
const CYL = { x0: 2.9, x1: 4.39, y: 0.71, r: 0.38 };
const CHEST = 1.385;
const CASE = [2.985, 3.872] as const;
/** The casing over chest and cylinder, from the frame round: (out, up). */
const CASE_RING: Pt[] = [[0.6, 0.44], [1.4, 0.44], [1.5, 0.6], [1.505, 1.24], [1.485, 1.4], [1.41, 1.53], [1.26, 1.59], [0.6, 1.59]];

function dressing(m: MeshBuilder, s: number, c: { x0: number; x1: number; y: number; z: number; r: number }): void {
  const X = (x: number) => c.x1 + CYL.x0 - x;
  const shim = { m, X } as unknown as Steam;
  const [a, b] = CASE;
  const sec: Ring = CASE_RING.map(([z, y]): [number, number] => [s * z, y]);
  m.sweep("paint", "x", sec, X(b), sec, X(a));
  const flankZ = (y: number): number => {
    for (let i = 2; i < CASE_RING.length; i++) { const [p, q] = [CASE_RING[i - 1]!, CASE_RING[i]!]; if (y <= q[1]) return p[0] + ((y - p[1]) / (q[1] - p[1])) * (q[0] - p[0]); }
    return 1.2;
  };
  const at = (off: number): Place => ([x, y]) => [X(x), y + (y > 1.4 ? off * 0.8 : 0), s * (flankZ(y) + off)];
  // the red line, stepping round the relief valve bosses at the upper corners
  const boss = 1.39;
  const [l, r] = [a + 0.07, b - 0.07];
  const curl = (e: number): Pt[] => [-90, -40, 0, 40, 90].map((d): Pt => { const k = (d * Math.PI) / 180; return [(e > 0 ? l : r) + e * (0.02 + 0.11 * Math.cos(k)), boss + 0.115 * Math.sin(k)]; });
  const path: Pt[] = [[l, 0.68], [l, 1.24], [l, 1.262], ...curl(1), [l, 1.515], [r, 1.515], ...curl(-1).reverse(), [r, 1.262], [r, 1.24], [r, 0.68]];
  line(shim, "lining", at(0.006), [0, 0, s], path, 0.02, { closed: true });
  for (const x of [a + 0.06, b - 0.08]) m.rod("strap", [X(x), boss, s * 1.47], [X(x), boss, s * 1.525], 0.05, 6);
  makersPlate(shim, s, 3.41, 1.155, 1.502, 0.34, 0.17);
  const drum = (mt: string, y: number, z: number, rows: readonly Pt[], n: number) => {
    for (let i = 0; i + 1 < rows.length; i++) m.sweep(mt, "x", ngon(n, rows[i]![0], Math.PI / n, s * z, y), X(rows[i]![1]), ngon(n, rows[i + 1]![0], Math.PI / n, s * z, y), X(rows[i + 1]![1]), i + 2 === rows.length);
  };
  // the steam chest reaching out of the casing at both ends, the cylinder and its covers under it
  drum("black", CHEST, 1.22, [[0.19, 3.0], [0.2, 2.7]], 12);
  drum("strap", CHEST, 1.22, [[0.05, 2.71], [0.05, 2.46]], 6);
  drum("black", CHEST, 1.22, [[0.19, 3.86], [0.2, 4.1]], 12);
  drum("steel", CHEST, 1.15, [[0.05, 4.09], [0.05, 4.3]], 6);
  drum("dust", CYL.y, 1.09, [[0.385, 3.02], [0.375, 2.84]], 14);
  drum("dust", CYL.y, 1.09, [[0.385, 3.84], [0.375, 3.99]], 14);
  // the cylinder's belly showing under the casing
  m.sweep("dust", "x", ngon(14, 0.384, Math.PI / 14, s * 1.09, CYL.y), X(3.03), ngon(14, 0.384, Math.PI / 14, s * 1.09, CYL.y), X(3.83), false);
  drum("steel", CYL.y, 1.12, [[0.11, 3.99], [0.11, 4.16]], 8);
  // the wide steam pipe up to the smokebox
  const ring = (rx: number, rz: number, z: number): Ring => ngon(12, 1, 0, 0, 0).map(([u, v]): [number, number] => [X(3.41) + u * rx, s * z + v * rz]);
  m.loft("paint", ring(0.15, 0.15, 1.1), 1.57, ring(0.145, 0.13, 0.97), 2.75, false);
  // drain cocks and their pipe
  m.rod("fitting", [X(3.05), 0.34, s * 1.2], [X(4.0), 0.34, s * 1.2], 0.018, 4);
}

/** The tall crosshead hung from its guide bars over the piston rod. */
function crosshead(m: MeshBuilder, s: number, at: (k: number, off?: number, dz?: number) => Vec3): void {
  // [along, up] on the outer face; the bars pass between its head and the bars' plane
  const plate = (mt: string, o: readonly Pt[], z: number, d: number) => m.slab(mt, o.map(([k, y]) => at(k, y, z)), [0, 0, -s * d]);
  plate("steel", [[-0.33, 0.2], [0.3, 0.2], [0.3, 0.46], [-0.33, 0.46]], 0.085, 0.03);
  plate("steel", [[-0.16, -0.12], [0.12, -0.12], [0.2, 0.0], [0.22, 0.2], [-0.22, 0.2]], 0.085, 0.03);
  for (const k of [-0.24, 0.22]) m.facets("fitting", [1, 2, 3, 4].flatMap((i) => [0, i, i + 1].map((j) => at(k + 0.05 * Math.cos((j * Math.PI) / 3), 0.33 + 0.05 * Math.sin((j * Math.PI) / 3), 0.089))), [0, 0, s]);
  m.rod("fitting", at(0, 0, 0.08), at(0, 0, 0.112), 0.075, 6);
}

/** The pony truck's frame inside its wheels. */
function truck(t: Steam): void {
  for (const s of [-1, 1]) panel(t, "grey", s, [[1.72, 0.5], [2.1, 0.32], [2.5, 0.32], [2.9, 0.5], [2.9, 0.64], [2.5, 0.76], [2.1, 0.76], [1.72, 0.64]], 0.64, 0.05);
  t.box("frame", 2.38, 2.88, 0.45, 0.7, -0.59, 0.59);
  // the wheels' broad worn hubs
  for (const s of [-1, 1]) t.cylZ("cap", LEAD, 0.44, s * 0.8, s * 0.885, 0.2, 10);
}

const PALETTE = csdPalette(PAINT, {
  roof: { color: "#53565b", roughness: 0.6 },
  apron: { color: "#4a4d54", roughness: 0.6 },
  drum: { color: "#1b1c20", roughness: 0.35 },
  lag: { color: "#5a554e", roughness: 0.8 },
  dust: { color: "#3b3835", roughness: 0.6 },
  star: { color: "#b4262a", roughness: 0.4 },
  starDark: { color: "#7f1a20", roughness: 0.4 },
  blueLine: { color: "#3f86c4", roughness: 0.5 },
  rod: { color: "#5f5b53", metallic: 0.3, roughness: 0.45 },
  cap: { color: "#5a5044", metallic: 0.3, roughness: 0.55 },
  headMetal: { color: "#4b4d50", metallic: 0.2, roughness: 0.6 },
  beam: { color: "#c22a2a", roughness: 0.5 },
});

function engine(): LocoSpec {
  return {
    title: "CSD 556.0",
    palette: PALETTE,
    heads: [0, END],
    beams: { front: false, rear: false },
    frame: { x0: 2.7, x1: 11.9, top: 1.3 },
    bogies: [{ x0: 1.7, x1: 2.9, y: 0.55 }],
    ownTruckFrames: true,
    drawOnTruckFrame: truck,
    gear: {
      wheels: [{ x: LEAD, d: 0.9, spokes: 10 }, ...COUPLED.map((x) => ({ x, d: 1.4, spokes: 15 }))],
      // at rest as 556.0506 stood: the left cranks up, the right ones a quarter turn behind
      engines: [{ coupled: [1, 2, 3, 4, 5], main: 3, cylinder: CYL, crank: 0.33, phase: 0.06, valveGear: true, trunnion: { x: 6.2, y: 1.46, foot: 0.42 }, valve: { x: 4.5, y: CHEST } }],
      leanWheels: true, hubCap: "cap", outerFacesOnly: true, ownCylinders: true, ownSlideBars: true, mainWeightSpan: 1.3,
      cylinderZ: 1.12, reference: 3, wheelMaterial: "wheel",
      cylinderDressing: dressing, crossheadParts: crosshead,
    },
    number: { text: CSD556_NUMBER },
    extras: (t) => {
      smokebox(t);
      deflectors(t);
      front(t);
      boiler(t);
      board(t);
      cab(t);
      t.m.scope("numbers", () => { for (const s of [-1, 1]) csdNumberPlate(t, { side: s, x: 12.765, z: CAB.half }, 2.135, CSD556_NUMBER, { w: 0.585, h: 0.215 }); });
    },
  };
}

// --- the tender ---------------------------------------------------------------------------------

/** The rear of 935.2532: number and maker's plate on the coal body's slope, the middle ladder looped over the deck, white lamps under a long rail, wide buffers. */
function tenderRear(t: Steam): void {
  const m = t.m;
  const { wall: X, beam, top } = TENDER_REAR;
  m.scope("rear", () => {
    const face: Place = ([z, y]) => [t.X(X) - 0.004, y, z];
    line(t, "lining", face, [-1, 0, 0], [[-1.36, 1.5], [1.36, 1.5], [1.4, 2.0], [1.4, 2.5], [1.39, 2.88], [-1.39, 2.88], [-1.4, 2.5], [-1.4, 2.0]], 0.02, { closed: true });
    const lip = ngon(8, 0.07, 0, t.X(X - 0.01), top - 0.05);
    m.sweep("paint", "z", lip, -1.42, lip, 1.42);
    // the ladder, its stiles looped over the deck
    for (const z of [-0.155, 0.155]) pipe(t, "black", [[X + 0.12, 1.6, z], [X + 0.12, 3.3, z], [X + 0.07, 3.46, z], [X - 0.04, 3.52, z], [X - 0.15, 3.46, z], [X - 0.2, 3.3, z], [X - 0.2, 3.08, z]], 0.02, 5);
    for (const y of [1.74, 2.09, 2.44, 2.78, 3.05]) t.box("strap", X + 0.1, X + 0.14, y, y + 0.022, -0.15, 0.15);
    for (const z of [-0.155, 0.155]) for (const y of [1.64, 2.9]) t.box("black", X, X + 0.11, y, y + 0.03, z - 0.012, z + 0.012);
    // the rail over the lamps, bent down round the right corner; the handrails; on the left one up to the deck
    pipe(t, "black", [[X + 0.07, 1.63, -1.0], [X + 0.07, 1.63, 1.28], [X + 0.06, 1.58, 1.33], [X + 0.05, 1.1, 1.34], [X - 0.03, 1.08, 1.33]], 0.02, 5);
    t.box("black", X, X + 0.06, 1.615, 1.64, -0.99, -0.96);
    pipe(t, "black", [[X + 0.05, 1.6, -0.87], [X + 0.05, 3.0, -0.87], [X - 0.04, 3.14, -0.87], [X - 0.2, 3.16, -0.87]], 0.018, 4);
    for (const s of [-1, 1]) {
      grabRail(t, "black", [X + 0.07, 1.2, s * 1.14], [X + 0.07, 2.27, s * 1.14], [-0.09, 0, 0], 0.02);
      grabRail(t, "black", [X - 0.5, 3.3, s * 1.24], [X - 0.12, 3.24, s * 1.24], [0, -0.22, 0]);
      beamLamp(t, -1, beam - 0.04, 1.5, s * 0.86, 1.3, { r: 0.135 });
      t.box("rodRed", beam - 0.2, beam - 0.08, 1.65, 1.72, s * 0.86 - 0.05, s * 0.86 + 0.05);
    }
    // on the slope: the hatch with its hinges, the number, the maker's plate
    const slope: Place = ([z, k]) => [t.X(6.55 + 0.27 * k) - 0.014, 3.87 - 0.34 * k + 0.012, z];
    m.slab("drum", ([[-0.34, 0.1], [0.34, 0.1], [0.34, 0.95], [-0.34, 0.95]] as Pt[]).map(slope), [0.02, -0.02, 0]);
    // the plate leans with the crown's fall behind the coal
    m.scope("numbers", () => csdNumberPlate(t, { end: -1, x: 6.575, z: -0.08 }, 4.03, TENDER_NUMBER, { w: 0.56, h: 0.19 }));
    t.box("black", 6.3, 6.57, 3.94, 4.12, -0.33, 0.17);
    const kolin: Place = ([z, y]) => [t.X(7.02) - 0.004, y, z];
    m.slab("plateFrame", ([[0.47, 3.36], [0.86, 3.36], [0.86, 3.6], [0.47, 3.6]] as Pt[]).map(kolin), [0.02, 0, 0]);
    sheet(t, "plate", ([z, y]) => [t.X(7.02) - 0.008, y, z], [[0.485, 3.375], [0.845, 3.375], [0.845, 3.585], [0.485, 3.585]], [-1, 0, 0]);
    for (const y of [3.42, 3.47, 3.52]) line(t, "plateText", ([z, v]) => [t.X(7.02) - 0.011, v, z], [-1, 0, 0], [[0.62, y], [0.82, y]], 0.016);
    sheet(t, "plateText", ([z, y]) => [t.X(7.02) - 0.011, y, z], ngon(8, 0.045, 0, 0.55, 3.5) as Pt[], [-1, 0, 0]);
    t.box("black", 6.8, 7.012, 3.365, 3.595, 0.48, 0.85);
    // the pipe clipped along the tank's foot on the left, down behind the last wheel
    pipe(t, "drum", [[0.2, 0.9, -1.41], [7.45, 0.9, -1.41], [7.68, 0.82, -1.4], [7.78, 0.62, -1.36], [7.8, 0.42, -1.3], [7.95, 0.34, -1.2]], 0.035, 6);
    for (const x of [0.9, 2.6, 4.3, 6.0, 7.3]) t.sideBox("fitting", -1, x, x + 0.05, 0.857, 1.0, 1.383, 1.455);
  });
  m.scope("buffer beam", () => {
    t.box("beam", beam - 0.14, beam, 0.86, 1.26, -1.1, 1.1);
    t.box("grey", X + 0.02, beam + 0.02, 1.262, 1.3, -1.12, 1.12);
    t.box("frame", 7.6, beam - 0.13, 0.85, 1.2, -0.95, 0.95);
    wideBuffers(t, -1, beam, TENDER_END);
    couplingAndHose(t, -1, beam);
    // the brake reservoir under it, right of the coupling
    const drum = ngon(10, 0.16, 0, t.X(beam - 0.39), 0.6);
    m.sweep("black", "z", drum, 0.12, drum, 0.86);
    for (const s of [-1, 1]) steps(t, s, beam - 0.17);
  });
}

const TENDER: CsdTenderOptions = {
  title: "CSD 556.0 tender",
  number: TENDER_NUMBER,
  numberX: 0.58,
  rear: tenderRear,
  palette: {
    ...PALETTE,
    coalLump: { color: "#303136", metallic: 0.1, roughness: 0.6 },
    coal: { color: "#121212", roughness: 1 },
    // its bogies wear the road's dust, the roller boxes grey paint
    wheel: { color: "#3b3834", roughness: 0.7 },
    grey: { color: "#403d3a", roughness: 0.7 },
    strap: { color: "#66676a", metallic: 0.2, roughness: 0.5 },
  },
};

/** The engine's or the tender's spec, by the `unit` parameter's value. */
export function csd556Spec(unit: string): LocoSpec {
  return unit === "tender" ? csdTender(PAINT, TENDER) : engine();
}

/** The distant model's spec: the same shapes as the kit's plain ones, which the LOD adapter draws in place of the extras. */
export function csd556LodSpec(unit: string): LocoSpec {
  if (unit === "tender") return csdTenderLod(PAINT, TENDER);
  return {
    ...engine(),
    beams: { rear: false, y0: 0.88, y1: 1.2, length: [BEAM, 0.3], half: 1.1 },
    boiler: { x0: DOOR.x, x1: CAB.x0, y: 3.11, r: 1.03, smokebox: BARREL[0]!.x - DOOR.x },
    chimney: { x: 2.545, top: 4.48, r: 0.38 },
    domes: [{ x: 6.4, top: 4.36, r: 0.5, len: 3.8 }],
    runningBoard: { profile: [[BEAM, PLATFORM], [1.23, PLATFORM], [BOARD.x0, BOARD.y], [BOARD.x1, BOARD.y]], half: BOARD.half, valance: 0.1, valanceMat: "white" },
    cab: { x0: CAB.x0, x1: 14.655, half: [[CAB.half, CAB.foot], [CAB.half, CAB.sill], [EAVE_Z, CAB.eave], [0.7, 4.22], [0, 4.33]], roofY: CAB.eave, windows: [{ x0: 12.0, x1: 13.56, y0: 3.07, y1: 3.64 }] },
    deflectors: { outlines: [[[0.61, 2.66], [DEFLECTOR_REAR, 2.71], [DEFLECTOR_REAR, 3.78], [0.98, 3.84], [0.61, 3.49]]], z: 1.42 },
  };
}
