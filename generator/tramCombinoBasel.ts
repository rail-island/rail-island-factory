// The Siemens Combino as Basel's BVB runs it (docs/models/recognisable-trams.md): a single-ended
// car of modular boxes with a deep coved cant rail. Its face is one great raked screen between
// broad body-coloured pillars, a black display box over it, a panel arched up into the glass
// below, round lamps and a black grooved coupler cover; a tall quarter window leans with the
// pillar behind it. Read off assets/siemens-combino (heights scaled to the published 3.4 m);
// d is metres back from the tip, +lat the car's left at the front.

import type { BusFace } from "./busFace.ts";
import type { CabNose, NoseLayer, NoseQuery } from "./cabNose.ts";
import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { letter } from "./facePatch.ts";
import { edgeAt } from "./seriesCab.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { wiperBar } from "./tramSkoda15t.ts";
import { arm, lay, lowFloor } from "./worldTramShapes.ts";
import type { TramWindow, WorldTramSpec } from "./worldTramKit.ts";
import { block, side } from "./vehicleParts.ts";

type P2 = [number, number];

const [HW, FLOOR, H, JOIN] = [1.15, 0.22, 3.4, 1.9];
/** The paint: the skirt's head, the stripe under the glass, the roof's foot. */
const [SKIRT, STRIPE0, STRIPE1, CANT] = [0.751, 1.05, 1.14, 3.3];
const SECTION: P2[] = [[HW, FLOOR], [HW, 2.72], [1.11, 2.98], [1.02, 3.19], [0.87, 3.33], [0.5, H]];

/** The quarter window's leaning front edge, [y, d]. */
const QUARTER: P2[] = [[0.98, 1.1], [1.6, 1.24], [2.2, 1.44], [2.6, 1.63], [2.72, 1.76]];
/** The screen's half width by height, wider toward the display. */
const screenHalf = (y: number): number => Math.min(0.92 + 0.055 * (y - 1.4), 0.985 - 0.32 * Math.max(0, y - 2.95));
/** The panel under the screen arches up into the glass. */
const screenFoot = (lat: number): number => 1.52 - 0.13 * (lat / 0.92) ** 2;
const [SCREEN1, DISPLAY1] = [2.77, 3.22];

const inScreen = (q: NoseQuery, g: number): boolean => q.d < 1.5 && Math.abs(q.lat) <= screenHalf(q.y) - g && q.y >= screenFoot(q.lat) + g;
const LAYERS: NoseLayer[] = [
  { mat: "seam", name: "bumper seam", where: { y: [0.745, 0.757] }, inside: (q) => q.y >= 0.745 && q.y <= 0.757 && q.d < 1.1 },
  { mat: "frame", name: "quarter window frame", where: { y: [0.98, 2.72] }, inside: (q) => q.y >= 0.98 && q.y <= 2.72 && q.d >= edgeAt(QUARTER, q.y) },
  { mat: "glass", name: "quarter window", where: { y: [1.03, 2.67] }, inside: (q) => q.y >= 1.03 && q.y <= 2.67 && q.d >= edgeAt(QUARTER, q.y) + 0.06 && q.d <= JOIN - 0.03 },
  { mat: "mask", name: "screen mask", where: { y: [1.38, DISPLAY1] }, inside: (q) => inScreen(q, 0) && q.y <= DISPLAY1 },
  { mat: "glass", name: "windscreen", where: { y: [1.4, SCREEN1] }, inside: (q) => inScreen(q, 0.03) && q.y <= SCREEN1 },
];

/** An arc stroke as triangles: centre, radius, degrees, its thickness from start to end. */
function stroke(c: P2, r: readonly [number, number], a: readonly [number, number], w: readonly [number, number, number], n: number): P2[] {
  const at = (i: number, s: number): P2 => {
    const k = i / n;
    const t = ((a[0] + (a[1] - a[0]) * k) * Math.PI) / 180;
    const half = (k < 0.5 ? w[0] + (w[1] - w[0]) * 2 * k : w[1] + (w[2] - w[1]) * (2 * k - 1)) / 2;
    const rr = r[0] + (r[1] - r[0]) * k + s * half;
    return [c[0] + rr * Math.cos(t), c[1] + rr * Math.sin(t)];
  };
  return Array.from({ length: n }, (_, i): P2[] => [at(i, -1), at(i, 1), at(i + 1, 1), at(i, -1), at(i + 1, 1), at(i + 1, -1)]).flat();
}

/** The BVB's sign: a curl and a crescent over it. */
const CURL: P2[] = [...stroke([-0.06, 1.23], [0.045, 0.12], [-80, 170], [0.02, 0.035, 0.07], 8), ...stroke([-0.06, 1.23], [0.12, 0.13], [170, 370], [0.07, 0.13, 0.008], 8), ...stroke([-0.02, 1.24], [0.22, 0.2], [120, -40], [0.012, 0.075, 0.012], 7)];

/** Lettering laid along the skin's own length from lat `from` on side `s`, so it keeps its shape round the corner. */
function roundText(m: MeshBuilder, n: CabNose, mat: string, text: string, s: number, from: number, y: number, h: number): void {
  const [w, gap] = [h * 0.6, h * 0.18];
  const width = strokeWidth(text, w, gap);
  // u by the length walked back along the skin
  const walk: P2[] = [[0, n.uAt(s * from, y)]];
  for (let k = 0; walk[walk.length - 1]![0] < width + 0.05 && k < 200; k++) {
    const [d, u] = walk[walk.length - 1]!;
    const [p, q] = [n.at(u, y).p, n.at(u + s * 0.02, y).p];
    walk.push([d + Math.hypot(q[0] - p[0], q[2] - p[2]), u + s * 0.02]);
  }
  const uOf = (d: number): number => edgeAt(walk, Math.max(0, d));
  m.scope("fleet number", () => {
    const tris = strokeText(text, 0, y, h, w, gap, false, h * 0.18);
    for (let i = 0; i + 2 < tris.length; i += 3) {
      const at = tris.slice(i, i + 3).map(([t, yy]): P2 => [uOf(s > 0 ? t : width - t), yy]);
      const pts = at.map(([u, yy]): Vec3 => { const [p, q] = [n.at(u, yy).p, n.normal(u, yy)]; return [p[0] + q[0] * 0.012, p[1] + q[1] * 0.012, p[2] + q[2] * 0.012]; });
      const out = n.normal(at[0]![0], at[0]![1]);
      m.facets(mat, pts, out);
      m.facets(mat, pts, [-out[0], -out[1], -out[2]]);
    }
  });
}

/** The great mirrors on dark arms from the roof's corners. */
function mirrors(m: MeshBuilder, n: CabNose): void {
  m.scope("mirrors", () => {
    const X = (d: number): number => n.s.e * (n.s.xTip - d);
    for (const s of [-1, 1]) {
      const pts: Vec3[] = [[X(1.0), 3.1, s * 0.98], [X(0.72), 3.12, s * 1.12], [X(0.5), 2.98, s * 1.24], [X(0.44), 2.66, s * 1.27]];
      for (let i = 1; i < pts.length; i++) m.rod("mirrorArm", pts[i - 1]!, pts[i]!, 0.055, 6);
      block(m, "black", X(0.5), X(0.36), 2.22, 2.68, ...side(s, 1.17, 1.35));
      block(m, "steel", X(0.508), X(0.5), 2.26, 2.64, ...side(s, 1.2, 1.35));
    }
  });
}

function endOf(front: boolean): BusFace {
  return {
    face: {
      dJoin: JOIN,
      dSide: 1.75,
      profile: [[FLOOR, 0.14], [0.3, 0.04], [0.42, 0], [0.76, 0], [1.05, 0.04], [1.4, 0.14], [2.0, 0.37], [2.5, 0.59], [2.8, 0.73], [3.24, 0.86], [3.3, 0.92], [3.35, 1.15], [H, JOIN]],
      // a broad front, its edges a tight radius beside the screen, then the cab's sides opening out to the body
      planInset: [[FLOOR, 0.11], [2.72, 0.1], [3.0, 0.06], [3.19, 0.02], [H, 0]],
      corner: [[FLOOR, 0.2], [3.2, 0.16], [H, 0.08]],
      cornerDepth: [[FLOOR, 0.2], [2.8, 0.17], [3.24, 0.12], [H, 0.01]],
      bulge: [[FLOOR, 0.17], [2.8, 0.13], [3.3, 0.06], [H, 0]],
      rows: [0.3, 0.42, 0.76, 1.05, 1.4, 1.7, 2.0, 2.5, 2.8, 3.24, 3.3, 3.35],
      cols: [5, 3, 2, 1],
      tolerance: 0.014,
      roofFrom: 3.27,
      panes: [],
      layers: LAYERS,
      lamps: [
        [-0.77, 1.05, 0.095, "lampHead"], [0.77, 1.05, 0.095, "lampHead"], [-0.575, 0.88, 0.07, "lampRed"], [0.575, 0.88, 0.07, "lampRed"],
        ...(front ? [] : [[-0.8, 0.34, 0.035, "lampRed"], [0.8, 0.34, 0.035, "lampRed"]] as Array<[number, number, number, string]>),
      ],
      pods: [{ lat: 0, y: 0.79, w: 0.78, h: 0.21, r: 0.03, proud: 0.06, depth: 0.2, mat: "black" }],
      fittings: (m, n) => {
        m.scope("coupler cover grooves", () => { for (const y of [0.745, 0.79, 0.835]) n.plate("mask", 0, y, [[-0.34, -0.008], [0.34, -0.008], [0.34, 0.008], [-0.34, 0.008]], 0.068, 0.02, { lat: 0, y: 0.79 }); });
        m.scope("route", () => {
          letter(m, n, "displayLed", "8", -0.55, 2.92, 0.2, 0.005, true);
          letter(m, n, "displayLed", front ? "NEUWEILERSTR" : "", 0.18, 2.935, 0.13, 0.005, true);
        });
        if (front) m.scope("line number", () => {
          n.plate("black", 0, 1.66, [[-0.11, -0.13], [0.11, -0.13], [0.11, 0.13], [-0.11, 0.13]], 0.014, 0.012);
          letter(m, n, "lettering", "8", 0, 1.575, 0.17, 0.02);
        });
        m.scope("sign", () => {
          n.decal("badge", CURL, 0.006);
          // its back too: seen along the curve
          m.facets("badge", CURL.map(([lat, y]): Vec3 => { const u = n.uAt(lat, y); const [p, q] = [n.at(u, y).p, n.normal(u, y)]; return [p[0] + q[0] * 0.006, p[1] + q[1] * 0.006, p[2] + q[2] * 0.006]; }), [-n.s.e, 0, 0]);
        });
        letter(m, n, "operator", "BVB", 0.27, 1.0, 0.075, 0.006, true);
        for (const s of [-1, 1]) roundText(m, n, "number", front ? "325" : "307", s, 0.87, 1.1, 0.13);
        m.scope("wiper", () => {
          wiperBar(m, n, [0.3, 1.46], [front ? 0.72 : -0.45, front ? 1.98 : 2.0]);
          wiperBar(m, n, [front ? 0.44 : 0.1, front ? 1.7 : 1.72], [front ? 0.82 : -0.56, front ? 1.98 : 2.1], 0.02, 0.026);
        });
        if (front) mirrors(m, n);
      },
    },
    bands: [[FLOOR, SKIRT, "skirt"], [SKIRT, STRIPE0, "lower"], [STRIPE0, 3.27, "body"]],
    roof: "body",
  };
}

const FACES = { front: endOf(true), rear: endOf(false) };

const GREEN = "#2fb08b";
const COLORS: Readonly<Record<string, Record<string, string>>> = {
  // BVB green with a white line under the windows (325, 328, 324 and 307 as photographed)
  basel: { skirt: GREEN, lower: GREEN, stripe: "#f2f2ee", body: GREEN, badge: "#f0cf1c", operator: "#f4f4f2", number: "#f4f4f2" },
  amsterdam: { skirt: "#1e3f8c", lower: "#f2f2ee", stripe: "#d3242c", body: "#f2f2ee", badge: "#f2f2ee", operator: "#f2f2ee", number: "#1e3f8c" },
  freiburg: { skirt: "#d3242c", lower: "#f2f2ee", stripe: "#f2f2ee", body: "#f2f2ee", badge: "#f2f2ee", operator: "#f2f2ee", number: "#2b2d30" },
};

export function baselCombinoSpec(length: number, livery: string): WorldTramSpec {
  // a cab module at each end and short modules between on bogies, long floating modules hung between them
  const sections = [6.4, ...Array.from({ length: length - 2 }, (_, k) => (k % 2 ? 3.9 : 6.6)), 6.4];
  const l = lay(sections, 0.4);
  const end = length - 1;
  const L = l.at(end, 6.4);
  // a window naming its glass is left out of the distant model (the narrow ones)
  const pane = (u0: number, u1: number, sash = true): TramWindow => ({ u: [u0, u1], y: [1.17, 2.66], fw: 0.05, frame: "frame", ...(sash ? { sash: 2.26 } : { mat: "glass" }) });
  const windows = (sd: 1 | -1): TramWindow[] => sections.flatMap((_, i): TramWindow[] => {
    const own = (list: ReadonlyArray<readonly [number, number, boolean?]>): TramWindow[] => list.map(([a, b, sash]) => pane(l.at(i, a), l.at(i, b), sash ?? true));
    if (i === 0) return [...(sd < 0 ? [{ ...pane(JOIN + 0.01, 2.75, false), y: [0.98, 2.72] as const }] : []), pane(3.3, 5.85)];
    if (i === end) return [pane(L - 5.85, L - 3.3), ...(sd < 0 ? [{ ...pane(L - 2.75, L - JOIN - 0.01, false), y: [0.98, 2.72] as const }] : [])];
    if (i % 2 === 0) return own([[0.55, 3.35]]);
    return sd < 0 ? own([[0.43, 6.17]]) : own([[0.25, 0.95, false], [2.5, 4.1], [5.65, 6.35, false]]);
  });
  const floating = sections.map((_, i) => i).filter((i) => i % 2 === 1);
  return lowFloor({
    sections, width: 2 * HW, height: H, front: "flat", doubleEnded: false,
    // a door behind each quarter window, two double doors in every floating module
    doors: [[2.0, 3.05], ...floating.flatMap((i): P2[] => [[l.at(i, 1.05), l.at(i, 2.4)], [l.at(i, 4.2), l.at(i, 5.55)]]), [L - 3.05, L - 2.0]],
    trucks: sections.map((_, i) => i).filter((i) => i % 2 === 0).map((i) => ({ at: i === 0 ? 4.5 : i === end ? L - 4.5 : l.mid(i), kind: "bogie" as const, wb: 1.8, cover: "skirt" })),
    collector: arm(3.9),
    colors: { roof: "#7d8285", mask: "#17181b", frame: "#1b1d20", mirrorArm: "#4a4d51", bellows: "#8b9093", container: "#5f6467", displayLed: "#b8c04a", seam: "#1d2b27", ...COLORS[livery]! },
    paint: [[SKIRT, "skirt"], [STRIPE0, "lower"], [STRIPE1, "stripe"], [CANT, "body"]],
    // dark equipment round the pantograph, containers over the bogie modules and the tail
    roofBoxes: [[2.4, 5.9, 0.62, 0.09, "container", 0.2], ...floating.slice(0, -1).map((i): [number, number, number, number, string, number] => [l.at(i + 1, 0.4), l.at(i + 1, 3.5), 0.7, 0.2, "container", 0.2]), [L - 5.7, L - 2.0, 0.7, 0.28, "container", 0.2]],
    over: {
      eave: CANT, section: SECTION, faces: FACES, noCoupler: true, sideWindows: windows,
      doorSill: 0.3, doorTop: 2.72, doorPaint: "bands", doorLights: { y: [[0.5, 2.62]], inset: 0.07 }, windows: [1.17, 2.66],
      // the distant model
      frontShape: { plan: [[0, 0.86], [1.0, 1]], top: [[0, 0.02], [0.14, 0.33], [0.86, 0.95], [1.2, 1]] },
      screen: [1.42, 3.24], sign: 0,
    },
  });
}
