// The Vienna ULF, Ultra Low Floor (docs/models/recognisable-trams.md): short modules hung between
// upright light grey portals, each a full arch over one pair of wheels under a joint, the skirt
// close to the rail. The ends taper in plan from the portal to a narrow face: a tall bowed screen
// in a light grey frame, black lamp recesses, the red band and a dark bumper standing out below.
// Measured on the maker's type drawing (135 px/m) and the photographs in assets/siemens-ulf;
// d is metres back from the tip, +lat the car's left at the front.

import type { BusFace } from "./busFace.ts";
import type { CabNose, NoseLayer, NoseQuery } from "./cabNose.ts";
import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { letter } from "./facePatch.ts";
import { edgeAt } from "./seriesCab.ts";
import { lodRoofBox } from "./lodKit.ts";
import { wiperBar } from "./tramSkoda15t.ts";
import { arm, lay, lowFloor } from "./worldTramShapes.ts";
import type { TramWindow, TruckSpec, WorldTramSpec } from "./worldTramKit.ts";
import { block, side } from "./vehicleParts.ts";

type P2 = [number, number];

const [HW, FLOOR, CROWN, JOIN, GAP] = [1.2, 0.16, 3.1, 1.49, 1.1];
/** An end module and a middle one, clear of the portals: 24.2 m over the type A, 35.5 m over the type B (Siemens). */
const [END, MODULE] = [3.075, 4.55];
/** The skirt's, the red band's and the dark glass ribbon's heads, the roof's foot. */
const [SKIRT, RED, RIBBON, CANT] = [0.7, 1.0, 2.62, 2.96];
const SECTION: P2[] = [[HW, FLOOR], [HW, 1.9], [1.175, RIBBON], [1.13, CANT], [1.02, 3.06], [0.6, CROWN]];

// ---------------------------------------------------------------------------
// the portals

/** A portal's half section, its outer skin and its inner one clear of the bellows; [z, y]. */
const OUTER: P2[] = [[1.225, 0.14], [1.225, 1.9], [1.2, 2.64], [1.15, 3.04], [1.0, 3.24], [0.6, 3.3]];
const INNER: P2[] = [[1.17, 0.14], [1.17, 1.9], [1.15, 2.6], [1.1, 2.98], [0.96, 3.17], [0.58, 3.22]];
const PORTAL = 0.47;

function portalArch(m: MeshBuilder, x: number): void {
  const whole = (half: P2[]): P2[] => [...half, ...[...half].reverse().map(([z, y]): P2 => [-z, y])];
  const [o, i] = [whole(OUTER), whole(INNER)];
  const [a, b] = [x - PORTAL, x + PORTAL];
  const quad = (p: Vec3, q: Vec3, r: Vec3, s: Vec3, n: Vec3): void => m.facets("body", [p, q, r, p, r, s], n);
  m.scope("arch", () => {
    for (let k = 0; k + 1 < o.length; k++) {
      const [p, q, r, s] = [o[k]!, o[k + 1]!, i[k + 1]!, i[k]!];
      const n: P2 = [q[1] - p[1], p[0] - q[0]];
      const out = n[0] * (p[0] + q[0]) + n[1] * 2 >= 0 ? 1 : -1;
      const len = Math.hypot(...n) * out;
      quad([a, p[1], p[0]], [b, p[1], p[0]], [b, q[1], q[0]], [a, q[1], q[0]], [0, n[1] / len, n[0] / len]);
      quad([a, s[1], s[0]], [b, s[1], s[0]], [b, r[1], r[0]], [a, r[1], r[0]], [0, -n[1] / len, -n[0] / len]);
      for (const [xe, nx] of [[a, -1], [b, 1]] as const) quad([xe, p[1], p[0]], [xe, q[1], q[0]], [xe, r[1], r[0]], [xe, s[1], s[0]], [nx, 0, 0]);
    }
    for (const s of [-1, 1]) quad([a, 0.14, s * 1.17], [b, 0.14, s * 1.17], [b, 0.14, s * 1.225], [a, 0.14, s * 1.225], [0, -1, 0]);
  });
  m.scope("hatches", () => {
    for (const s of [-1, 1]) {
      const z = side(s, 1.215, 1.229);
      for (const [y0, y1] of [[1.02, 1.52], [1.66, 1.89]] as const) {
        for (const y of [y0, y1]) block(m, "portalSeam", x - 0.25, x + 0.25, y, y + 0.012, ...z);
        for (const xx of [x - 0.25, x + 0.238]) block(m, "portalSeam", xx, xx + 0.012, y0 + 0.012, y1, ...z);
      }
      block(m, "portalSeam", x - PORTAL + 0.02, x + PORTAL - 0.02, 0.8, 0.812, ...z);
      block(m, "lampAmber", x - 0.13, x - 0.06, 1.7, 1.82, ...side(s, 1.215, 1.24));
      block(m, "lampAmber", x - 0.13, x - 0.06, 0.62, 0.7, ...side(s, 1.215, 1.235));
    }
  });
}

const portal = (at: number): TruckSpec => ({
  at, kind: "portal", wb: 0,
  shell: (m, x) => portalArch(m, x),
  shellLod: (m, x) => lodRoofBox(m, "body", x - PORTAL, x + PORTAL, HW + 0.02, HW - 0.02, 0.1, 3.3),
});

// ---------------------------------------------------------------------------
// the ends

// The bumper's ledge (0.64-0.72) rises 1 in 2: a flatter one, seen from the point cabNose.ts judges outside by, would face inward.
const PROFILE: P2[] = [[FLOOR, 0.26], [0.26, 0.12], [0.38, 0.015], [0.48, 0], [0.58, 0.02], [0.64, 0.07], [0.72, 0.23], [1.36, 0.24], [1.5, 0.25], [1.9, 0.36], [2.35, 0.57], [2.7, 0.8], [2.95, 1.0], [3.03, 1.22], [CROWN, JOIN]];
const [RADIUS, DEPTH, BULGE] = [0.15, 0.13, 0.06];
/** Where the light grey frame's rear edge runs behind the face. */
const pillar = (y: number): number => edgeAt(PROFILE, Math.max(y, 0.72)) + BULGE + DEPTH + 0.12;

const screenHalf = (y: number): number => 0.79 - 0.035 * (y - 1.4);
const screenFoot = (lat: number): number => 1.37 + 0.06 * (lat / 0.79) ** 2;
const screenHead = (lat: number): number => 2.93 - 0.035 * (lat / 0.75) ** 2;
/** The screen's outline `g` inside its edge, its corners cut round. */
function inScreen(q: NoseQuery, g: number): boolean {
  const [x, lo, hi] = [screenHalf(q.y) - g - Math.abs(q.lat), q.y - screenFoot(q.lat) - g, screenHead(q.lat) - g - q.y];
  if (Math.abs(q.u) > 2 || x < 0 || lo < 0 || hi < 0) return false;
  const r = 0.055;
  const y = Math.min(lo, hi);
  return x >= r || y >= r || Math.hypot(r - x, r - y) <= r;
}
/** A lamp recess: pointed toward the middle, running to the frame's edge. */
const inRecess = (q: NoseQuery): boolean => Math.abs(q.u) <= 2 && q.y >= RED && q.y <= 1.2 && Math.abs(q.lat) >= 0.46 + 0.05 * ((q.y - RED) / 0.2) && Math.abs(q.lat) <= 0.835;

const LAYERS: NoseLayer[] = [
  { mat: "body", name: "frame", inside: (q) => q.y >= 0.72 && q.d <= pillar(q.y) },
  { mat: "skirt", name: "bumper", where: { y: [FLOOR, 0.72] }, inside: (q) => q.y <= 0.72 && q.d <= 0.6 },
  { mat: "band", name: "red panel", where: { face: true, y: [0.72, RED] }, inside: (q) => Math.abs(q.u) <= 2 && Math.abs(q.lat) <= 0.835 && q.y >= 0.72 && q.y <= RED },
  { mat: "trim", name: "lamp recesses left", where: { face: true, y: [RED, 1.2] }, inside: (q) => q.lat < 0 && inRecess(q) },
  { mat: "trim", name: "lamp recesses right", where: { face: true, y: [RED, 1.2] }, inside: (q) => q.lat > 0 && inRecess(q) },
  { mat: "trim", name: "screen edge", where: { face: true, y: [1.33, 2.96] }, inside: (q) => inScreen(q, 0) },
  { mat: "glass", name: "windscreen", where: { face: true, y: [1.33, 2.96] }, inside: (q) => inScreen(q, 0.035) },
  { mat: "glass", name: "cab side window", where: { side: true, y: [1.05, 2.5] }, inside: (q) => q.side && q.y >= 1.05 && q.y <= 2.5 && q.d >= pillar(q.y) + 0.05 && q.d <= JOIN - 0.05 },
];

/** The Wiener Linien arrows: two slanted bars, red over grey, about the middle. */
const ARROW: P2[] = [[-0.13, 1.17], [-0.05, 1.235], [0.15, 1.235], [-0.13, 1.17], [0.15, 1.235], [0.07, 1.17]];
const arrowLow: P2[] = ARROW.map(([z, y]): P2 => [-z + 0.0, 2.33 - y - 0.005]);

function mirror(m: MeshBuilder, n: CabNose): void {
  m.scope("mirrors", () => {
    // on the platform side, the viewer's left, hung well ahead of the screen
    const X = (d: number): number => n.s.e * (n.s.xTip - d);
    m.rod("steel", [X(1.12), 2.97, 0.8], [X(0.12), 2.6, 1.02], 0.018, 6);
    m.rod("steel", [X(1.2), 2.8, 0.92], [X(0.12), 2.52, 1.02], 0.014, 6);
    m.rod("steel", [X(0.12), 2.62, 1.02], [X(0.12), 2.4, 1.02], 0.018, 6);
    block(m, "trim", X(0.18), X(0.06), 2.1, 2.44, 0.92, 1.13);
    block(m, "steel", X(0.188), X(0.18), 2.13, 2.41, 0.94, 1.1);
  });
}

function endOf(front: boolean): BusFace {
  const bar = (_m: MeshBuilder, n: CabNose, mat: string, lat: number, y: number, w: number, h: number, proud: number): void => n.plate(mat, lat, y, [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], proud, 0.03);
  return {
    face: {
      dJoin: JOIN,
      dSide: 1.44,
      profile: PROFILE,
      corner: [[FLOOR, RADIUS], [2.95, RADIUS], [CROWN, 0.1]],
      cornerDepth: [[FLOOR, DEPTH], [2.95, DEPTH], [3.03, 0.06], [CROWN, 0.01]],
      planInset: [[FLOOR, 0.32], [0.64, 0.32], [0.72, 0.33], [1.9, 0.33], [RIBBON, 0.32], [CANT, 0.27], [3.03, 0.12], [CROWN, 0]],
      bulge: [[FLOOR, BULGE], [2.95, BULGE], [CROWN, 0]],
      rows: PROFILE.slice(1, -1).map(([y]) => y),
      cols: [4, 3, 2, 1],
      tolerance: 0.014,
      roofFrom: CANT,
      panes: [],
      layers: LAYERS,
      fittings: (m, n) => {
        const d = (lat: number, y: number, r: number, lens: string): void => n.lamp(lat, y, r, lens, "steel", 12, -0.02);
        m.scope("lamps", () => {
          for (const s of [-1, 1]) {
            if (front) { d(s * 0.61, 1.1, 0.062, "lampHead"); d(s * 0.745, 1.1, 0.05, "lampAmber"); }
            else {
              for (const lat of [0.565, 0.665, 0.765]) bar(m, n, "lampRed", s * lat, 1.1, 0.08, 0.15, 0.012);
              bar(m, n, "reflector", s * 0.62, 0.86, 0.17, 0.055, 0.014);
            }
          }
        });
        m.scope("display", () => {
          for (const y of [2.42, 2.76]) bar(m, n, "displayFrame", 0, y, 1.2, 0.022, 0.012);
          for (const s of [-1, 1]) bar(m, n, "displayFrame", s * 0.59, 2.59, 0.022, 0.32, 0.012);
          letter(m, n, "displayLed", front ? "J" : "44", -0.44, 2.48, 0.2, 0.01);
          letter(m, n, "displayLed", front ? "KARLSPLATZ" : "DORNBACH", 0.14, 2.52, front ? 0.105 : 0.13, 0.01);
        });
        m.scope("sign", () => { n.decal("band", ARROW, 0.01); n.decal("portalSeam", arrowLow, 0.01); });
        letter(m, n, "lettering", front ? "25" : "44", 0, 0.79, 0.14, 0.006);
        m.scope("grille", () => { for (const y of [0.47, 0.51, 0.55]) bar(m, n, "trim", 0, y, 0.44, 0.024, 0.012); });
        if (front) {
          m.scope("wiper", () => { wiperBar(m, n, [0.02, 1.4], [0.42, 1.82]); wiperBar(m, n, [0.1, 1.55], [0.6, 2.0], 0.02, 0.026); });
          mirror(m, n);
        }
      },
    },
    bands: [[FLOOR, SKIRT, "skirt"], [SKIRT, RED, "band"], [RED, RIBBON, "ribbon"], [RIBBON, CANT, "body"]],
    roof: "body",
  };
}

const FACES = { front: endOf(true), rear: endOf(false) };

export function viennaUlfCarSpec(b: boolean): WorldTramSpec {
  const sections = [END, ...Array.from({ length: b ? 5 : 3 }, () => MODULE), END];
  const l = lay(sections, GAP);
  const n = sections.length;
  const L = l.at(n - 1, END);
  const middle = sections.map((_, i) => i).slice(1, -1);
  const pane = (u0: number, u1: number): TramWindow => ({ u: [u0, u1], y: [1.05, 2.5], fw: 0.035, frame: "trim", sash: 2.12 });
  const windows = (sd: 1 | -1): TramWindow[] => [
    ...(sd < 0 ? [pane(1.62, 2.94)] : []),
    ...middle.flatMap((i) => (sd < 0 ? [[0.2, 1.53], [1.58, 2.97], [3.02, 4.35]] : [[0.2, 1.53], [3.02, 4.35]]).map(([p, q]) => pane(l.at(i, p!), l.at(i, q!)))),
    ...(sd < 0 ? [pane(L - 2.94, L - 1.62)] : []),
  ];
  return lowFloor({
    sections, gap: GAP, width: 2 * HW, height: 3.3, front: "flat", doubleEnded: false,
    // a double door in every module, beside the portal in the ends
    doors: [[1.54, 2.87], ...middle.map((i): P2 => [l.at(i, 1.605), l.at(i, 2.945)]), [L - 2.87, L - 1.54]],
    trucks: Array.from({ length: n - 1 }, (_, i) => portal(l.joint(i))),
    collector: arm(3.055),
    // Wiener Linien (cars 25, 44, 45 and 78): light grey, dark grey round the glass and below, a red band
    colors: {
      body: "#c6c8c9", skirt: "#44484d", band: "#cf2230", ribbon: "#474d53", roof: "#b4b7b9", trim: "#17181b", bellows: "#26282b", container: "#3c4044",
      portalSeam: "#7f8386", handrail: "#ee6a1e", reflector: "#ff6a5c", displayLed: "#b9c45a", displayFrame: "#8d938c",
    },
    paint: [[SKIRT, "skirt"], [RED, "band"], [RIBBON, "ribbon"], [CANT, "body"]],
    // the dark equipment between the portals, the light covers rising to the first and last
    roofBoxes: [[1.5, 3.055, 0.86, -0.1, "body", 0.6], ...middle.map((i): [number, number, number, number, string, number] => [l.at(i, 0.15), l.at(i, 4.4), 0.9, -0.08, "container", 0.1]), [L - 3.055, L - 1.5, 0.86, -0.1, "body", 0.6]],
    over: {
      floor: FLOOR, eave: CANT, section: SECTION, faces: FACES, noCoupler: true, sideWindows: windows, maxBendDeg: 25,
      doorSill: 0.22, doorTop: 2.52, doorPaint: "bands", doorLights: { y: [[0.88, 2.42]], inset: 0.055, round: 0.17, rail: { y: [0.94, 1.62], mat: "handrail" } }, windows: [1.05, 2.5],
      // the distant model
      frontShape: { plan: [[0, 0.62], [0.12, 0.72], [JOIN, 1]], top: [[0, 0.01], [0.24, 0.05], [0.36, 0.3], [0.8, 0.72], [1.2, 0.93], [JOIN, 1]] },
      screen: [1.36, 2.93], sign: 0,
    },
  });
}
