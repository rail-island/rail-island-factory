// The Tatra KT4 (trams.ts; docs/models/recognisable-trams.md "tatra-kt4"): the KT4D of East
// Germany as Goerlitz ran it, car 6 in ivory with a red belt (assets/tatra-kt4/SOURCES.md). Two
// short sections, each on one bogie under its middle, and the bellows between them. Lengths come
// from vlakosimdb's tram_ckd_kt4 drawing; the ends, a flat narrow face with a raked one-piece
// screen between cab sides tapering straight back to the first door, from photographs.

import { ngon, type MaterialSpec, type MeshBuilder } from "./meshBuilder.ts";
import type { Volume } from "./csdCoachParts.ts";
import { Tram, articulate, type Pt, type PxBox, type SourceVolume, type TramMap } from "./tramKit.ts";
import { tramLod } from "./lodTrams.ts";
import { TRAM_COLLECTOR_TOP } from "./collector.ts";
import { t3Bogie } from "./tatraT3Face.ts";
import { TramEnd, roundRect, type TramEndShape } from "./tramEnds.ts";
import { disc, letter, patch, rail, rounded, toU } from "./facePatch.ts";
import { block } from "./vehicleParts.ts";

type Band = [number, number, string];

/** tram_ckd_kt4 (22 by 4 m side canvas) onto the published 18.11 m body, 2.2 m width and 3.1 m height. */
export const KT4_MAP: TramMap = { c: 11.1, kx: 18.11 / 21.2, ky: 3.1 / 3.25, kz: 1, side: 4, end: 4 };
const { kx, ky } = KT4_MAP;
/** Metres above the rail to source y. */
const sy = (h: number): number => h / ky;

/** The cross-section: sides bulging to 1.1 m at the belt, a tight roof edge, a flat roof. */
const SECTION: Pt[] = [[-1, 0.3], [1, 0.3], [1.1, 1.7], [0.97, 3.0], [0.88, 3.15], [0.55, 3.25], [-0.55, 3.25], [-0.88, 3.15], [-0.97, 3.0], [-1.1, 1.7]];
const BODIES: Array<[number, number]> = [[0.5, 10.6], [11.5, 21.7]];
/** Metres back from an end where its surface meets the saloon, ahead of the first door. */
const JOIN = 1.2;
const [JF, JR] = [0.5 + JOIN / kx, 21.7 - JOIN / kx];
const BODY: SourceVolume = {
  plan: [[0.5, 0.68], [JF, 1.085], [1.99, 1.1], [20.21, 1.1], [JR, 1.085], [21.7, 0.68]],
  top: [[0.5, sy(1.6)], [0.86, 3.05], [1.0, 3.25], [21.2, 3.25], [21.34, 3.05], [21.7, sy(1.6)]],
  bottom: [[0.5, 0.75], [0.8, 0.5], [4.3, 0.5], [4.5, 0.82], [7.0, 0.82], [7.2, 0.5], [14.6, 0.5], [14.8, 0.82], [17.6, 0.82], [17.8, 0.5], [21.4, 0.5], [21.7, 0.75]],
};
/** One bogie under the middle of each section (source x). */
export const KT4_BOGIES = [5.75, 16.2];

/** The windows' head: a little under the drawing's row 10, as photographed. */
const WY = [10.7, 23] as const;
const win = (list: Array<readonly [number, number]>): PxBox[] => list.map(([a, b]) => [a, WY[0], b, WY[1]]);
const RIGHT = win([[39, 58], [59, 78], [99, 105], [116, 122], [143, 162], [163, 182]]);
const LEFT = win([[20.3, 38], [39, 58], [59, 78], [79, 98], [99, 105], [116, 122], [123, 142], [143, 162], [163, 182], [183, 201]]);
/** Four four-leaf folding doors on the right, two lights to a leaf, a grey ventilation panel over each. */
const DOOR_HEAD = (4 - sy(2.58)) * 10;
const DOORS: Array<{ box: PxBox; lights: PxBox[] }> = [20, 80, 124, 184].map((u) => ({
  box: [u, DOOR_HEAD, u + 17, 35],
  lights: [0, 1, 2, 3].flatMap((i): PxBox[] => {
    const [a, b] = [u + 0.3 + i * 4.1 + 0.85, u + 0.3 + (i + 1) * 4.1 - 0.85];
    return [[a, (4 - sy(2.49)) * 10, b, (4 - sy(1.73)) * 10], [a, (4 - sy(1.62)) * 10, b, (4 - sy(0.8)) * 10]];
  }),
}));

const PALETTE: Record<string, MaterialSpec> = {
  cream: { color: "#efe6bd", roughness: 0.5 },
  red: { color: "#d3301f", roughness: 0.5 },
  panel: { color: "#74797d", roughness: 0.6 },
  bumperGrey: { color: "#9a9c9b", roughness: 0.6 },
  emblem: { color: "#efc53a", roughness: 0.5 },
  lampClear: { color: "#dfe3e4", roughness: 0.25 },
  plate: { color: "#f0f0ea", roughness: 0.5 },
  pantograph: { color: "#7f2f24", roughness: 0.6 },
};
/** Ivory with the red belt from the bumper to a hand under the sills. */
const BELT = [0.8, sy(1.36)] as const;
const MAIN: Band[] = [[0, BELT[0], "cream"], [BELT[0], BELT[1], "red"], [BELT[1], 3.16, "cream"], [3.16, 3.4, "roof"]];
const CAB: Band[] = [[0, BELT[0], "cream"], [BELT[0], BELT[1], "red"], [BELT[1], sy(1.66), "cream"], [sy(1.66), sy(2.88), "glass"], [sy(2.88), 3.16, "cream"], [3.16, 3.4, "roof"]];

const GLASS = [1.68, 2.9] as const;
/** Both ends: upright to the belt, the screen raked 0.25 m over its height, the visor's lip over it. */
const END: TramEndShape = {
  join: JOIN,
  profile: [[0.5 * ky, 0.03], [0.665, 0.02], [0.763, 0], [1.36, 0], [1.64, 0.05], [1.96, 0.1145], [2.28, 0.179], [2.61, 0.2455], [2.93, 0.31], [2.965, 0.24], [3.03, 0.27], [3.1, 0.55]],
  face: [[0.5 * ky, 0.68], [1.4, 0.7], [1.64, 0.71], [2.93, 0.745], [3.03, 0.73], [3.1, 0.5]],
  corner: 0.1,
  plan: (t) => 0.02 * t * t + 0.045 * t ** 12,
  // the skirt's slanted front edge
  cut: [[0.5 * ky, 0.62], [0.665, 0.17]],
  cols: [4, 3, 3, 1],
};

/** The KT4's joint: hinge height (source), bellows outline (Factory) and folds, bend limit. */
function joint(t: Tram) {
  return {
    hingeY: 0.9,
    profile: [[-1.0, t.fy(0.6)], [1.0, t.fy(0.6)], [1.05, t.fy(1.7)], [0.92, t.fy(3.1)], [-0.92, t.fy(3.1)], [-1.05, t.fy(1.7)]] as Array<[number, number]>,
    folds: 5,
    depth: 0.045,
    maxBendDeg: 40,
  };
}

const sides = [1, -1] as const;
const sideName = (s: number): string => (s > 0 ? "right side" : "left side");
const circle = (r: number): Pt[] => disc(r, 14);

/** An end's glass: the screen and the two raked quarter panes in one black surround, and the driver's window behind them. */
function glazing(v: TramEnd): void {
  const { m, n } = v;
  const [y0, y1] = GLASS;
  m.scope("glass surround", () => {
    const back = (g: number): Pt[] => [[0.6 + g, y0 + 0.07], [0.6 + g, y1 - 0.07], [0.545 + g, y1 + g]];
    const right = back(0.025).map(([d, y]): Pt => [v.u(1, d, y), y]);
    const foot: Pt = [v.u(1, 0.545, y0 - 0.025), y0 - 0.025];
    const half = [foot, ...right];
    patch(m, n, "rubber", [...half, ...[...half].reverse().map(([u, y]): Pt => [-u, y])], 0.003);
  });
  m.scope("screen", () => patch(m, n, "glass", toU(n, [[-0.625, y0], [0.625, y0], [0.645, y0 + 0.03], [0.68, y1 - 0.03], [0.665, y1], [-0.665, y1], [-0.68, y1 - 0.03], [-0.645, y0 + 0.03]]), 0.007));
  for (const sg of sides) m.scope(sg * v.e < 0 ? "right pane" : "left pane", () => {
    v.sidePatch("glass", sg, [[0.15, y0], [0.53, y0], [0.58, y0 + 0.07], [0.58, y1 - 0.07], [0.53, y1], [0.41, y1]], 0.007);
    for (const [mat, g, proud] of [["rubber", 0.022, 0.003], ["glass", 0, 0.007]] as const) v.sidePatch(mat, sg, rounded([0.68, 1.14], [y0 + 0.02, y1 - 0.06], 0.08, 0.08, 2, [g, g]), proud);
    // the driver's window slides in a bright frame, as the saloon's upper lights
    for (const [a, b, c, d] of [[0.69, 1.13, 2.42, 2.445], [0.9, 0.922, 2.445, 2.83]] as const) v.sidePatch("frame", sg, [[a, c], [b, c], [b, d], [a, d]], 0.01);
  });
}

function fittings(v: TramEnd): void {
  const { m, n, e } = v;
  const front = e > 0;
  m.scope("bumper", () => rail(m, n, "bumperGrey", [[0.668, -0.01], [0.672, 0.05], [0.79, 0.05], [0.795, -0.01]], 1.95));
  m.scope("lamps", () => {
    for (const sg of sides) m.scope(sg * e < 0 ? "right" : "left", () => {
      if (front) {
        m.scope("rim", () => n.plate("steel", sg * 0.475, 1.0, circle(0.118), 0.03, 0.05));
        m.scope("lens", () => n.plate("lampHead", sg * 0.475, 1.0, circle(0.096), 0.036, 0.01));
      } else {
        m.scope("cluster", () => n.plate("rubber", sg * 0.44, 1.08, roundRect(0.36, 0.13, 0.02), 0.02, 0.05));
        m.scope("tail", () => n.plate("lampRed", sg * 0.44, 1.08, roundRect(0.1, 0.1, 0.012, 1), 0.028, 0.012));
        m.scope("reversing", () => n.plate("lampClear", sg * 0.44 - sg * 0.115, 1.08, roundRect(0.1, 0.1, 0.012, 1), 0.028, 0.012, { lat: sg * 0.44, y: 1.08 }));
      }
    });
  });
  // the upright clusters behind the front's corners, amber over clear; the outer chamber of the rear's
  m.scope("indicators", () => {
    for (const sg of sides) m.scope(sg * e < 0 ? "right side" : "left side", () => {
      if (!front) return n.plate("lampAmber", sg * 0.555, 1.08, roundRect(0.1, 0.1, 0.012, 1), 0.028, 0.012, { lat: sg * 0.44, y: 1.08 });
      v.sideBox("rubber", sg, 0.17, 1.08, 0.1, 0.31, 0.012, 0.04);
      v.sideBox("lampAmber", sg, 0.17, 1.155, 0.078, 0.13, 0.03, 0.025);
      v.sideBox("lampClear", sg, 0.17, 1.005, 0.078, 0.13, 0.03, 0.025);
    });
  });
  m.scope("fleet number", () => letter(m, n, "marking", "6", 0, 1.44, 0.15));
  if (front) {
    m.scope("emblem", () => {
      letter(m, n, "emblem", "SWG", 0, 1.03, 0.13);
      for (const y of [0.985, 1.19]) patch(m, n, "emblem", toU(n, [[-0.15, y], [0.15, y], [0.15, y + 0.018], [-0.15, y + 0.018]]), 0.003);
    });
    m.scope("destination", () => {
      for (const [a, b, text] of [[-0.56, -0.42, "3"], [-0.32, 0.36, "TIERPARK"]] as const) {
        patch(m, n, "plate", toU(n, [[a, 2.6], [b, 2.6], [b, 2.8], [a, 2.8]]), 0.011);
        letter(m, n, "marking", text, (a + b) / 2, 2.645, text.length > 1 ? 0.1 : 0.12, 0.015);
      }
    });
    m.scope("wipers", () => { for (const lat of [-0.3, 0.32]) m.rod("rubber", ...([[lat, GLASS[0] - 0.05], [lat - 0.22, GLASS[0] + 0.5]] as Pt[]).map(([a, y]) => { const f = n.frameAt(a, y); return f.p.map((c, i) => c + f.n[i]! * 0.03) as [number, number, number]; }) as [[number, number, number], [number, number, number]], 0.012, 4); });
    for (const sg of sides) m.scope(sg < 0 ? "right mirror" : "left mirror", () => v.mirror(sg, [0.63, 2.3], [0.36, 2.0, 0.2], [0.17, 0.3], "frame", "rubber"));
  }
}

/** The coupler: a drawbar out to a heavy grey head with its round face. */
function coupler(t: Tram, e: number): void {
  const m = t.m, y = 0.5;
  t.coupler(e, t.fx(e > 0 ? 1.3 : 20.9), t.fx(e > 0 ? 0 : 22), y);
  const x = t.fx(e > 0 ? 0 : 22);
  const [a, b] = [x - e * 0.3, x - e * 0.09].sort((p, q) => p - q) as [number, number];
  m.scope("head", () => {
    block(m, "underframe", a, b, y - 0.13, y + 0.06, -0.17, 0.17);
    const drum = ngon(10, 0.09, 0, (a + b) / 2, y + 0.11);
    m.sweep("underframe", "z", drum, -0.24, drum, 0.24);
  });
}

export function tatraKt4(): MeshBuilder {
  const t = new Tram(PALETTE, KT4_MAP);
  const m = t.m;
  const inside = (b: PxBox, i: number): boolean => b[0] / 10 >= BODIES[i]![0] - 0.05 && b[2] / 10 <= BODIES[i]![1] + 0.05;
  const sectionDraw = (i: number) => () => {
    const [a, b] = BODIES[i]!;
    const e = i === 0 ? 1 : -1;
    const own = (list: PxBox[]) => list.filter((bx) => inside(bx, i));
    const doors = DOORS.filter((d) => inside(d.box, i));
    const saloon: Volume = { ...t.vol("saloon", SECTION, BODY, i === 0 ? JF : a, i === 0 ? b : JR, MAIN), openings: t.doorOpenings(1, doors) };
    const end = new TramEnd(m, e, t.fx(i === 0 ? a : b), saloon, END, [[0.8 * ky, "cream"], [1.36, "red"], [3.1, "cream"]], "roof");
    m.scope("body", () => {
      m.scope(e > 0 ? "front cab" : "rear cab", () => { end.draw(); glazing(end); });
      m.scope("saloon", () => t.volume(saloon));
    });
    for (const s of sides) m.scope(sideName(s), () => {
      const list = own(s > 0 ? RIGHT : LEFT);
      m.scope("windows", () => list.forEach((w, k) => m.scope(`window ${k + 1}`, () => t.window(saloon, s, t.box(w), { frame: "rubber", fw: 0.03, round: 0.09, thin: true }))));
      m.scope("sliding lights", () => list.forEach((w) => {
        const q = t.box(w), xm = (q.x0 + q.x1) / 2, bar = 2.4;
        if (q.x1 - q.x0 < 1) return;
        t.sidePanel(saloon, "frame", s, { x0: q.x0 + 0.03, x1: q.x1 - 0.03, y0: bar, y1: bar + 0.03 }, 0.016, 0.01);
        t.sidePanel(saloon, "frame", s, { x0: xm - 0.012, x1: xm + 0.012, y0: bar + 0.03, y1: q.y1 - 0.03 }, 0.014, 0.01);
      }));
      if (s < 0) {
        // the traction equipment's louvres in the belt under the first window
        if (i === 0) m.scope("louvres", () => { for (const [u, v0] of [[22, 0], [27, 0]] as const) for (let k = 0; k < 6; k++) t.sidePanel(saloon, "seam", s, { x0: t.fx((u + 4.2) / 10), x1: t.fx(u / 10), y0: 1.0 + v0 + k * 0.055, y1: 1.022 + v0 + k * 0.055 }, 0.004, 0.003); });
        return;
      }
      m.scope("doors", () => doors.forEach((d, k) => m.scope(`door ${k + 1}`, () => {
        const q = t.box(d.box);
        t.door(saloon, s, q, "cream", {
          opens: { kind: "fold", leaves: 4 },
          leafWork: (clip) => d.lights.forEach((g, j) => { const c = clip(t.box(g)); if (c) m.scope(`light ${j + 1}`, () => t.window(saloon, s, c, { frame: "rubber", fw: 0.014, round: 0.07, thin: true })); }),
        });
        m.scope("ventilation panel", () => t.window(saloon, s, { x0: q.x0 + 0.04, x1: q.x1 - 0.04, y0: 2.62, y1: 2.87 }, { frame: "rubber", glass: "panel", fw: 0.012, round: 0.05, thin: true }));
        m.scope("step", () => block(m, "underframe", q.x0, q.x1, 0.4, 0.465, 0.94, 1.045));
      })));
    });
    m.scope(e > 0 ? "front end" : "rear end", () => {
      fittings(end);
      m.scope("coupler", () => coupler(t, e));
    });
    m.scope("roof equipment", () => {
      if (i === 0) {
        m.scope("pantographs", () => m.scope("pantograph", () => t.singleArm(t.fx(4.6), t.fx(5.3), 1, t.fy(3.25), TRAM_COLLECTOR_TOP)));
        m.scope("horn", () => block(m, "panel", t.fx(1.7) - 0.07, t.fx(1.7) + 0.07, 3.09, 3.27, 0.28, 0.42));
        m.scope("vent", () => t.roofBox("roofBox", 8.6, 9.3, 3.23, 3.35, 0.3, 0.03));
      } else {
        m.scope("resistor box", () => t.roofBox("roofBox", 16.3, 17.8, 3.23, 3.62, 0.55, 0.06));
        for (const [a0, a1] of [[12.8, 13.5], [19.2, 19.7]] as const) m.scope("vent", () => t.roofBox("roofBox", a0, a1, 3.23, 3.35, 0.3, 0.03));
      }
    });
    m.scope("running gear", () => m.scope("bogie", () => t3Bogie(m, t.fx(KT4_BOGIES[i]!), 1.9, 0.35, t.fy(0.82))));
  };
  const J = joint(t);
  articulate(t, BODIES.map(([a, b], i) => ({ x0: t.fx(b), x1: t.fx(a), draw: sectionDraw(i) })), t.fy(J.hingeY), J, J.maxBendDeg);
  return m;
}

/** The KT4 from afar (lodTrams.ts): two sections and the bellows, as the full rig. */
export function tatraKt4Lod(): MeshBuilder {
  return tramLod({
    map: KT4_MAP, palette: PALETTE, section: SECTION, body: BODY,
    bodies: BODIES, cabs: [JF, JR], main: MAIN, cab: CAB, glass: ["glass"],
    windows: { right: RIGHT, left: LEFT },
    roofBoxes: [{ x: [16.3, 17.8], y: [3.23, 3.62], half: 0.55 }, { x: [8.6, 9.3], y: [3.23, 3.35], half: 0.3, optional: true }],
    bogies: KT4_BOGIES.map((x) => ({ x, wb: 1.9, r: 0.35, top: 0.8 })),
    joint: joint(new Tram({}, KT4_MAP)),
  }, 200);
}
