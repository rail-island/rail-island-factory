// Zurich's Cobra, VBZ Be 5/6 (docs/models/recognisable-trams.md): five box-sided modules
// on single steered axles, driven from one end, its seven doors on the right. The face:
// a slanted screen over a pointed black hood with the lamps in its lower corners, the
// black running back under the cab side windows, a white band sweeping up behind it, a
// blue jaw with a slatted grille, the display in a white arch under a blue cap that runs
// down into the blue stripe of the sides. Read off the photographs in assets/zurich-cobra
// (3082 at 96 px/m, 3030's left side at 135 px/m); d is metres back from the tip.

import type { BusFace } from "./busFace.ts";
import type { NoseLayer } from "./cabNose.ts";
import { letter } from "./facePatch.ts";
import { edgeAt } from "./seriesCab.ts";
import { flankLetters } from "./tramEurotram.ts";
import { wiperBar } from "./tramSkoda15t.ts";
import { block } from "./vehicleParts.ts";
import type { TramWindow, WorldTramSpec } from "./worldTramKit.ts";
import { arm, lay, lowFloor } from "./worldTramShapes.ts";

type P2 = [number, number];

const HW = 1.2;
const JOIN = 1.82;
/** The blue below, the stripe's foot and head, the roof's foot. */
const [BELT, STRIPE0, STRIPE1, CANT] = [1.02, 2.81, 3.1, 3.46];
const SECTION: P2[] = [[HW, 0.22], [HW, CANT], [HW - 0.06, 3.55], [HW - 0.18, 3.6], [0.5, 3.6]];

// the paint's edges along the flank, heights by d
/** The jaw's head: level round the front, rising to the belt. */
const JAW: P2[] = [[0, 0.64], [0.6, 0.64], [0.95, 0.72], [JOIN, BELT]];
/** The hood's foot, over the white band. */
const HOOD: P2[] = [[0, 0.88], [0.45, 0.88], [0.8, 0.95], [1.2, 1.07], [1.72, 1.3]];
/** The black's head: the screen's, then down over the side window. */
const BLACK: P2[] = [[0, 2.86], [1.15, 2.86], [1.35, 2.8], [1.72, 2.6]];
/** The cap's foot: over the display, then down into the stripe. */
const CAP: P2[] = [[0, 3.33], [1.2, 3.33], [1.4, 3.16], [1.6, 2.94], [JOIN, STRIPE0]];
const SCREEN = 1.4;
/** The screen's half width by height: it narrows a little upward. */
const half = (y: number): number => 1.0 - 0.05 * (y - SCREEN);

/** A lamp unit in the hood's lower corner, slanted: the half width of its height by lat. */
const lampIn = (lat: number, y: number): boolean => {
  const k = (Math.abs(lat) - 0.52) / 0.44;
  return k >= 0 && k <= 1 && y >= 0.885 + 0.02 * k && y <= 0.905 + 0.14 * Math.sqrt(k);
};

const layers = (front: boolean): NoseLayer[] => [
  { mat: "band", name: "jaw", where: { y: [0.2, BELT] }, inside: (q) => q.y <= edgeAt(JAW, q.d) },
  { mat: "cap", name: "cap", where: { y: [STRIPE0, 3.6] }, inside: (q) => q.y >= edgeAt(CAP, q.d) },
  { mat: "hood", name: "hood", where: { y: [0.88, 2.87] }, inside: (q) => q.d <= 1.72 && q.y >= edgeAt(HOOD, q.d) && q.y <= edgeAt(BLACK, q.d) },
  { mat: "glass", name: "windscreen", where: { face: true, y: [1.36, 2.8] }, inside: (q) => q.y >= SCREEN - 0.03 * (1 - q.lat * q.lat) && q.y <= 2.8 && Math.abs(q.lat) <= half(q.y) && q.d < 1.3 },
  { mat: "glass", name: "cab side window", where: { y: [1.38, 2.76] }, inside: (q) => q.y >= 1.38 && q.y <= edgeAt(BLACK, q.d) - 0.05 && q.d >= 0.98 + (q.y - 1.38) * 0.2 && q.d <= 1.67 },
  { mat: "display", name: "display", where: { face: true, y: [2.93, 3.24] }, inside: (q) => Math.abs(q.lat) <= 0.86 && q.y >= 2.93 && q.y <= 3.24 && q.d < 1.6 },
  { mat: front ? "lampClear" : "lampRed", name: "lamp units", where: { face: true, y: [0.88, 1.05] }, inside: (q) => q.lat < 0 && lampIn(q.lat, q.y) },
  { mat: front ? "lampClear" : "lampRed", name: "lamp units", where: { face: true, y: [0.88, 1.05] }, inside: (q) => q.lat > 0 && lampIn(q.lat, q.y) },
];

function face(front: boolean): BusFace {
  return {
    face: {
      dJoin: JOIN,
      dSide: 1.7,
      profile: [[0.22, 0.5], [0.4, 0.27], [0.58, 0.08], [0.82, 0], [0.95, 0.02], [1.1, 0.1], [1.25, 0.24], [1.4, 0.4], [2.1, 0.68], [2.86, 0.98], [3.24, 1.11], [3.38, 1.2], [3.5, 1.36], [3.57, 1.56], [3.6, JOIN]],
      corner: [[0.22, 0.55], [3.0, 0.5], [3.6, 0.4]],
      cornerDepth: [[0.22, 1.1], [0.82, 1.3], [1.4, 1.0], [2.86, 0.62], [3.24, 0.52], [3.5, 0.3], [3.6, 0]],
      bulge: [[0.22, 0.16], [0.95, 0.16], [2.86, 0.12], [3.6, 0]],
      rows: [0.4, 0.58, 0.82, 0.95, 1.1, 1.25, 1.4, 2.1, 2.86, 3.24, 3.38, 3.5, 3.57],
      cols: [4, 7, 1, 1],
      tolerance: 0.014,
      roofFrom: CANT,
      panes: [],
      layers: layers(front),
      pods: [0.4, 0.44, 0.48, 0.52].map((y) => ({ lat: 0, y: y + 0.02, w: 0.5, h: 0.03, r: 0.012, proud: 0.05, depth: 0.12, mat: "grille" })),
      lamps: front ? [[-0.82, 0.955, 0.04, "lampHead"], [0.82, 0.955, 0.04, "lampHead"], [-1.12, 1.45, 0.035, "lampAmber"], [1.12, 1.45, 0.035, "lampAmber"]] : [],
      decals: [{ mat: "route3", pts: [[-0.8, 2.96], [-0.52, 2.96], [-0.52, 3.21], [-0.8, 3.21]] }],
      fittings: (m, n) => {
        const X = (d: number) => n.s.e * (n.s.xTip - d);
        m.scope("route", () => {
          letter(m, n, "body", "3", -0.66, 2.99, 0.19, 0.022, true);
          letter(m, n, front ? "route" : "routeOff", "KLUSPLATZ", 0.16, 3.0, 0.15, 0.004, true);
        });
        m.scope("number", () => flankLetters(m, n, "body", "3082", 1.74, 0.36, 0.11, HW));
        if (!front) return;
        // Zurich's shield between its two lions
        m.scope("crest", () => {
          n.decal("body", oval(0.125, 0.055), 0.004);
          n.decal("cap", oval(0.035, 0.045), 0.007);
        });
        m.scope("wipers", () => { wiperBar(m, n, [0.05, 1.42], [0.56, 1.8]); wiperBar(m, n, [0.14, 1.42], [0.6, 1.76]); wiperBar(m, n, [0.55, 1.45], [0.62, 2.25]); });
        // the long white mirror hung from the cap, on the door side only
        m.scope("mirrors", () => {
          block(m, "band", X(1.42), X(1.32), 3.24, 3.33, 1.1, 1.34);
          block(m, "body", X(1.36), X(1.24), 2.72, 3.36, 1.26, 1.37);
          block(m, "body", X(1.38), X(1.2), 2.22, 2.7, 1.22, 1.4);
          block(m, "steel", X(1.4), X(1.383), 2.26, 2.66, 1.24, 1.38);
          block(m, "hood", X(1.33), X(1.27), 2.69, 2.73, 1.29, 1.34);
        });
      },
    },
    bands: [[0.22, BELT, "body"], [BELT, CANT, "body"]],
    roof: "cap",
  };
}

/** The crest's fields: ovals on the hood, as triangles, [lat, y]. */
const oval = (w: number, h: number): P2[] => Array.from({ length: 10 }, (_, i) => {
  const at = (k: number): P2 => [w * Math.cos((k * Math.PI) / 5), 1.09 + h * Math.sin((k * Math.PI) / 5)];
  return [[0, 1.09] as P2, at(i), at(i + 1)];
}).flat();

const FACES = { front: face(true), rear: face(false) };

/** A cab and four bays, three modules of three bays, four bays and the tail. */
const SECTIONS = [8.8, 5.6, 5.6, 5.6, 8.8];
const GAP = 0.4;
const L = 36;

const COLORS = {
  skirt: "#2672b4", band: "#2672b4", body: "#eef0f1", cap: "#2b86c4", hood: "#1f222a", roof: "#c3c7c9", display: "#262b2d", route: "#d8dc4a", routeOff: "#454b4c", route3: "#1c9c84",
  grille: "#1d5c94", lampClear: "#d4dade", doorLeaf: "#1b1d20", seal: "#1b1d20", vent: "#8d9396", bellows: "#a4a8a8", pantograph: "#a5a9ab",
};

export function cobraSpec(): WorldTramSpec {
  const l = lay(SECTIONS, GAP);
  const doors: P2[] = [[2.02, 3.44], [l.at(1, 0.3), l.at(1, 1.7)], [l.at(1, 3.9), l.at(1, 5.3)], [l.at(2, 2.1), l.at(2, 3.5)], [l.at(3, 0.3), l.at(3, 1.7)], [l.at(3, 3.9), l.at(3, 5.3)], [L - 3.44, L - 2.02]];
  const pane = (u: number): TramWindow => ({ u: [u - 0.7, u + 0.7], y: [1.12, 2.56], frame: "seal", fw: 0.04, round: 0.15, sash: 2.16 });
  const ends = [4.37, 6.06, 7.75];
  const right = [...ends, l.at(1, 2.8), l.at(2, 1.05), l.at(2, 4.55), l.at(3, 2.8), ...ends.map((u) => L - u)].map(pane);
  const left = [2.75, ...ends, ...[1, 2, 3].flatMap((i) => [l.at(i, 1.08), l.at(i, 2.8), l.at(i, 4.52)]), ...[2.75, ...ends].map((u) => L - u)].map(pane);
  return lowFloor({
    sections: SECTIONS, gap: GAP, width: 2 * HW, height: 3.6, front: "pointed", doubleEnded: false, gauge: 1000,
    doors,
    // Be 5/6: six single axles, one under each joint and one under each end
    trucks: [{ at: 1.5, kind: "axle", wb: 0 }, ...[0, 1, 2, 3].map((i) => ({ at: l.joint(i), kind: "portal" as const, wb: 0 })), { at: L - 1.5, kind: "axle", wb: 0 }],
    collector: arm(5.6),
    colors: COLORS,
    paint: [[BELT, "band"], [STRIPE0, "body"], [STRIPE1, "band"], [CANT, "body"]],
    roofBoxes: [
      [2.4, 4.4, 0.85, 0.09, "vent"], [6.9, 8.6, 0.75, 0.24, "vent", 0.2],
      ...[1, 2, 3].flatMap((i): Array<readonly [number, number, number, number, string, number]> => [[l.at(i, 0.5), l.at(i, 2.0), 0.75, 0.24, "vent", 0.2], [l.at(i, 3.3), l.at(i, 5.1), 0.75, 0.18, "vent", 0.2]]),
      [L - 8.5, L - 6.8, 0.75, 0.24, "vent", 0.2],
    ],
    over: {
      eave: CANT, section: SECTION, faces: FACES, noCoupler: true, skirted: true,
      windows: [1.12, 2.56], sideWindows: (s) => (s > 0 ? right : left),
      doorSill: 0.31, doorTop: 2.74, doorLights: { y: [[0.55, 2.6]], inset: 0.08 },
      // the distant model
      frontShape: {
        plan: [[0, 0.5], [0.16, 0.64], [0.5, 0.86], [1.3, 1]],
        top: [[0, 0], [0.4, 0.03], [0.98, 0.66], [1.2, 0.9], [1.7, 1]],
        apron: [[0, 0.6], [0.45, -1]],
      },
      screen: [SCREEN, 3.24], sign: 0.34,
    },
  });
}
