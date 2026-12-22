// The GT4 (trams.ts; docs/models/recognisable-trams.md "kvag-gt4"): Maschinenfabrik Esslingen's
// articulated tram of 1959 as Stuttgart ran it, SSB 632 in yellow, black and white
// (assets/gt4/SOURCES.md). Two sections, each on one bogie, meeting in a narrow slit; narrow
// round ends of three tall panes under a black roof with its route number box, one lamp over
// another in the middle of the front, the skirt hiding the bogies. Lengths are measured in metres
// back from the front's tip on the photographs, scaled to the published length and bogie centres.

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { Volume } from "./csdCoachParts.ts";
import type { Vec3 } from "./meshCore.ts";
import { Tram, articulate, type Pt, type PxBox, type SourceVolume, type TramMap } from "./tramKit.ts";
import { tramLod } from "./lodTrams.ts";
import { TRAM_COLLECTOR_TOP } from "./collector.ts";
import { TramEnd, roundRect, type TramEndShape } from "./tramEnds.ts";
import { disc, letter, patch, rail, rounded } from "./facePatch.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block } from "./vehicleParts.ts";

type Band = [number, number, string];

/** The scale of vlakosimdb's tram_kvag_gt4 drawing onto 18.8 m over the couplings and 2.2 m width. */
export const GT4_MAP: TramMap = { c: 7.25, kx: 18.2 / 14.1, ky: 3.3 / 3.6, kz: 2.2 / 2.4, side: 4, end: 4 };
const { kx, ky, kz } = GT4_MAP;
const LENGTH = 18.2;
/** Metres back from the front's tip to source x, metres above the rail to source y, a side box of both. */
const sx = (d: number): number => 0.3 + d / kx;
const sy = (h: number): number => h / ky;
const box = (d0: number, d1: number, h0: number, h1: number): PxBox => [sx(d0) * 10, (4 - sy(h1)) * 10, sx(d1) * 10, (4 - sy(h0)) * 10];

const FOOT = 0.33;
/** The black line under the windows, the gutter, the roof's crown. */
const LINE = [1.42, 1.53] as const, GUTTER = 2.92, CROWN = 3.15;
/** Upright sides, a slight tumblehome over the line, the roof rounded over the gutter. */
const SECTION: Pt[] = (() => {
  const half: Pt[] = [[1.1, FOOT], [1.1, 1.56], [1.045, GUTTER], [0.98, 2.99], [0.78, 3.09], [0.45, CROWN]];
  const s = half.map(([z, y]): Pt => [z / kz, sy(y)]);
  return [...s.map(([z, y]): Pt => [-z, y]).reverse().slice(-1), ...s, ...s.slice(1).reverse().map(([z, y]): Pt => [-z, y])];
})();
/** The two sections, metres back from the front's tip: the front one the longer. */
const SPLIT = [9.3, 9.48] as const;
const BODIES: Array<[number, number]> = [[sx(0), sx(SPLIT[0])], [sx(SPLIT[1]), sx(LENGTH)]];
/** The bogies (source x), one under each section, 10.0 m apart in the model. */
export const GT4_BOGIES = [3.4, 11.15];
const JOIN = 0.74;
const fromRear = (pts: Pt[]): Pt[] => pts.map(([d, v]): Pt => [LENGTH - d, v]).reverse();
const plan: Pt[] = [[0, 0.42], [0.15, 0.6], [0.4, 0.76], [JOIN, 0.82], [3.05, 1.1]];
const top: Pt[] = [[0, 1.4], [0.05, 1.6], [0.2, GUTTER], [0.3, 3.03], [0.6, CROWN]];
const bottom: Pt[] = [[0, 0.6], [0.3, 0.55], [0.6, FOOT]];
const BODY: SourceVolume = {
  plan: [...plan, ...fromRear(plan)].map(([d, z]): Pt => [sx(d), z / kz]),
  top: [...top, ...fromRear(top)].map(([d, h]): Pt => [sx(d), sy(h)]),
  bottom: [...bottom, ...fromRear(bottom)].map(([d, h]): Pt => [sx(d), sy(h)]),
};

const SILL = 1.59, HEAD = 2.66;
const row = (d0: number, pitch: number, n: number): PxBox[] => Array.from({ length: n }, (_, i) => box(d0 + i * pitch, d0 + (i + 1) * pitch - 0.06, SILL, HEAD));
/** Front section: three windows between the doors on the right; two narrow ones and four on the left. Rear: four a side, and the wide last one on the left. */
const NARROW: PxBox[] = [box(0.9, 1.67, SILL, HEAD), box(1.92, 2.69, SILL, HEAD)];
const RIGHT = [row(3.22, 1.36, 3), row(9.97, 1.24, 4)];
const LEFT = [[...NARROW, ...row(3.45, 1.33, 4)], [...row(9.97, 1.24, 4), box(LENGTH - 2.38, LENGTH - 0.86, SILL, HEAD)]];
/** Doors on the right: behind the front end, ahead of the joint, ahead of the rear end; [d0, d1, the dark post's half width]. */
const DOORS: Array<Array<readonly [number, number, number]>> = [[[0.78, 2.5, 0.08], [7.42, 8.74, 0.035]], [[LENGTH - 2.5, LENGTH - 0.78, 0.08]]];

const PALETTE: Record<string, MaterialSpec> = {
  yellow: { color: "#f2b410", roughness: 0.45 },
  black: { color: "#1f2124", roughness: 0.5 },
  white: { color: "#f0f0ea", roughness: 0.5 },
  roof: { color: "#3b3e43", roughness: 0.75 },
  roofBox: { color: "#4a4e54", roughness: 0.75 },
  sign: { color: "#e9ecdc", roughness: 0.4 },
  bellows: { color: "#1b1c1e", roughness: 0.95 },
};
const bands = (list: Band[]): Band[] => list.map(([a, b, mat]) => [sy(a), sy(b), mat]);
const MAIN = bands([[0, LINE[0], "yellow"], [LINE[0], LINE[1], "black"], [LINE[1], GUTTER, "white"], [GUTTER, 3.6, "roof"]]);
const CAB = bands([[0, LINE[0], "yellow"], [LINE[0], LINE[1], "black"], [LINE[1], SILL, "white"], [SILL, HEAD, "glass"], [HEAD, GUTTER, "white"], [GUTTER, 3.6, "roof"]]);

const PLAN: Pt[] = [[0, 0], [0.25, 0.008], [0.45, 0.03], [0.58, 0.07], [0.7, 0.14], [0.81, 0.23], [0.9, 0.335], [0.96, 0.45], [1, 0.6]];
const planAt = (t: number): number => { const i = Math.max(1, PLAN.findIndex(([v]) => t <= v)); const [[a, da], [b, db]] = [PLAN[i - 1]!, PLAN[i]!]; return da + ((t - a) / (b - a)) * (db - da); };
/** Both ends: the sides taper and close in one round, the yellow a little proud, the panes leaning back 0.1 m, the roof's lip standing over them. */
const END: TramEndShape = {
  join: JOIN,
  profile: [[FOOT, 0.03], [0.7, 0.01], [1.0, 0], [LINE[0], 0.025], [LINE[1], 0.035], [1.8, 0.065], [2.15, 0.1], [2.5, 0.135], [GUTTER, 0.17], [2.99, 0.14], [3.09, 0.3], [CROWN, 0.55]],
  face: [[FOOT, 0.79], [1.56, 0.79], [GUTTER, 0.75], [2.99, 0.72], [3.09, 0.55], [CROWN, 0.32]],
  corner: 0.5,
  plan: (t) => planAt(t),
  // the skirt's concave front edge
  cut: [[FOOT, 0.64], [0.37, 0.52], [0.46, 0.41], [0.59, 0.34]],
  cols: [4, 5, 2, 1],
};

/** The GT4's joint: hinge height (source), bellows outline (Factory) and folds, bend limit. */
function joint() {
  return {
    hingeY: 0.95,
    profile: [[-1.06, FOOT + 0.06], [1.06, FOOT + 0.06], [1.06, 1.56], [1.0, GUTTER], [0.72, 3.07], [-0.72, 3.07], [-1.0, GUTTER], [-1.06, 1.56]] as Array<[number, number]>,
    folds: 1,
    depth: 0.02,
    maxBendDeg: 35,
  };
}

const sides = [1, -1] as const;
const sideName = (s: number): string => (s > 0 ? "right side" : "left side");

/** An end's three panes in black rubber: the middle one and the taller two round the corners. */
function glazing(v: TramEnd): void {
  const { m, n, e } = v;
  const foot = SILL - 0.01, head = e > 0 ? 2.435 : HEAD;
  const pane = (name: string, make: (g: number) => Pt[]) => m.scope(name, () => {
    patch(m, n, "rubber", make(0.022), 0.004);
    patch(m, n, "glass", make(0), 0.008);
  });
  const uMid = (g: number, y: number): number => n.uAt(0.4 + g, y);
  pane("screen", (g) => rounded([-uMid(g, 2), uMid(g, 2)], [foot - g, head + g], 0.13, 0.07, 2));
  for (const sg of sides) pane(sg * e < 0 ? "right corner pane" : "left corner pane", (g) => {
    const [a, b] = [n.uAt(0.485 - g, 2), v.u(1, 0.64 + g, 2)];
    return rounded([a, b], [foot - g, HEAD + g], 0.22, 0.12, 2).map(([u, y]): Pt => [sg * u, y]);
  });
  if (e > 0) m.scope("destination", () => {
    patch(m, n, "rubber", rounded([-uMid(0.02, 2.5), uMid(0.02, 2.5)], [2.475, 2.685], 0.13, 0.07, 2), 0.006);
    letter(m, n, "sign", "HAUPTBAHNHOF", 0, 2.543, 0.074, 0.011);
  });
}

/** The route number box on the roof's front edge: a rounded housing sloping down behind, its white number on black. */
function routeBox(v: TramEnd, text: string): void {
  const { m, e } = v;
  const [y0, y1, half] = [2.95, 3.38, 0.205];
  const face = roundRect(2 * half, y1 - y0, 0.07).map(([z, y]): Pt => [z, y + (y0 + y1) / 2]);
  const back = face.map(([z, y]): Pt => [z, y0 + (y - y0) * 0.45]);
  const [xf, xb] = [v.x(0.13), v.x(0.62)];
  m.scope("housing", () => (e > 0 ? m.sweep("roofBox", "x", back, xb, face, xf) : m.sweep("roofBox", "x", face, xf, back, xb)));
  const at = (pts: Pt[], x: number): Vec3[] => pts.map(([a, y]): Vec3 => [x, y, -e * a]);
  m.scope("board", () => m.slab("black", at(roundRect(0.3, 0.33, 0.05).map(([z, y]): Pt => [z, y + 3.165]), xf + e * 0.006), [-e * 0.004, 0, 0]));
  const h = 0.23, w = 0.1, gap = 0.035;
  m.scope("number", () => m.facets("sign", at(strokeText(text, -strokeWidth(text, w, gap) / 2, 3.05, h, w, gap, false, 0.036), xf + e * 0.01), [e, 0, 0]));
}

function fittings(v: TramEnd): void {
  const { m, n, e } = v;
  const front = e > 0;
  const lamp = (name: string, mat: string, y: number, r: number) => m.scope(name, () => {
    m.scope("rim", () => n.plate("steel", 0, y, disc(r, 14), 0.035, 0.06));
    m.scope("lens", () => n.plate(mat, 0, y, disc(r * 0.84, 14), 0.043, 0.012));
  });
  m.scope("bumper", () => rail(m, n, "black", [[0.594, -0.01], [0.598, 0.07], [0.698, 0.07], [0.702, -0.01]], v.u(1, 0.37, 0.65)));
  m.scope("lamps", () => {
    if (front) { lamp("upper head lamp", "lampHead", 1.25, 0.115); lamp("lower head lamp", "lampHead", 0.975, 0.115); lamp("tail lamp", "lampRed", 0.79, 0.055); }
    else { lamp("head lamp", "lampHead", 1.09, 0.1); lamp("tail lamp", "lampRed", 0.86, 0.06); }
  });
  m.scope("fleet number", () => {
    letter(m, n, "marking", "632", -0.33, 0.77, 0.13);
    // and on the side the emblem is not on
    const side = (sg: number, d0: number, text: string, y: number, h: number) => {
      const w = h * 0.6, gap = h * 0.18, W = strokeWidth(text, w, gap);
      const tris = strokeText(text, -W / 2, y, h, w, gap, false, h * 0.19);
      m.facets("marking", tris.map(([a, yy]): Vec3 => { const u = v.u(sg, d0 + sg * a, yy); const [p, q] = [n.at(u, yy).p, n.normal(u, yy)]; return [p[0] + q[0] * 0.004, p[1], p[2] + q[2] * 0.004]; }), n.normal(sg * 2.5, y));
    };
    if (front) side(1, 0.56, "632", 0.67, 0.15);
    m.scope("emblem", () => {
      // the front's right corner, the rear's left one
      const sg = -1, [d, y] = [0.54, 0.77];
      for (const [mat, g, proud] of [["marking", 0.016, 0.003], ["yellow", 0, 0.006]] as const) v.sidePatch(mat, sg, rounded([d - 0.13, d + 0.13], [y - 0.16, y + 0.16], 0.04, 0.04, 2, [g, g]), proud);
      const w = 0.07, h = 0.17, gap = 0.02;
      const tris = strokeText("SSB", -strokeWidth("SSB", w, gap) / 2, y - h / 2, h, w, gap, false, 0.026);
      m.facets("marking", tris.map(([a, yy]): Vec3 => { const u = v.u(sg, d + sg * a, yy); const [p, q] = [n.at(u, yy).p, n.normal(u, yy)]; return [p[0] + q[0] * 0.01, p[1], p[2] + q[2] * 0.01]; }), n.normal(sg * 2.5, y));
    });
  });
  m.scope("route number", () => routeBox(v, "21"));
  if (!front) return;
  m.scope("wiper", () => m.rod("rubber", ...([[0.12, 1.55], [0.33, 2.08]] as Pt[]).map(([a, y]) => { const f = n.frameAt(a, y); return f.p.map((c, i) => c + f.n[i]! * 0.035) as Vec3; }) as [Vec3, Vec3], 0.013, 4));
  m.scope("mirror", () => v.mirror(-1, [0.2, 2.76], [0.24, 2.25, 0.5], [0.19, 0.27], "white", "sign"));
}

/** The coupler: a drawbar under the bumper to its round head. */
function coupler(t: Tram, e: number, root: number, head: number): void {
  const m = t.m, y = 0.5;
  t.coupler(e, root, head, y);
  const [a, b] = [head - e * 0.24, head - e * 0.085].sort((p, q) => p - q) as [number, number];
  m.scope("head", () => { m.rod("underframe", [a, y, 0], [b, y, 0], 0.15, 12); block(m, "underframe", a, b, y + 0.1, y + 0.2, -0.17, 0.17); });
}

export function gt4Tram(): MeshBuilder {
  const t = new Tram(PALETTE, GT4_MAP);
  const m = t.m;
  const sectionDraw = (i: number) => () => {
    const [a, b] = BODIES[i]!;
    const e = i === 0 ? 1 : -1;
    const doors = DOORS[i]!.map(([d0, d1, post]) => ({ box: box(d0, d1, 0.4, 2.77), d0, d1, post }));
    const saloon: Volume = { ...t.vol("saloon", SECTION, BODY, i === 0 ? sx(JOIN) : a, i === 0 ? b : sx(LENGTH - JOIN), MAIN), openings: t.doorOpenings(1, doors) };
    const end = new TramEnd(m, e, t.fx(i === 0 ? a : b), saloon, END, [[LINE[0], "yellow"], [LINE[1], "black"], [GUTTER, "white"], [CROWN, "roof"]], "roof");
    m.scope("body", () => {
      m.scope(e > 0 ? "front cab" : "rear end", () => { end.draw(); glazing(end); });
      m.scope("saloon", () => t.volume(saloon));
    });
    for (const s of sides) m.scope(sideName(s), () => {
      const list = (s > 0 ? RIGHT : LEFT)[i]!;
      m.scope("windows", () => list.forEach((w, k) => m.scope(`window ${k + 1}`, () => t.window(saloon, s, t.box(w), { frame: "rubber", fw: 0.024, round: 0.085, thin: true }))));
      // sliding upper lights in dull metal
      m.scope("upper lights", () => list.forEach((w) => {
        const q = t.box(w), y = 2.37, xm = (q.x0 + q.x1) / 2;
        t.sidePanel(saloon, "frame", s, { x0: q.x0 + 0.026, x1: q.x1 - 0.026, y0: y, y1: y + 0.026 }, 0.016, 0.01);
        if (q.x1 - q.x0 > 1) t.sidePanel(saloon, "frame", s, { x0: xm - 0.012, x1: xm + 0.012, y0: y + 0.026, y1: q.y1 - 0.026 }, 0.014, 0.01);
      }));
      if (s > 0) m.scope("doors", () => doors.forEach((d, k) => m.scope(`door ${k + 1}`, () => {
        const xm = t.fx(sx((d.d0 + d.d1) / 2)), half = (d.d1 - d.d0) / 2;
        t.door(saloon, s, t.box(d.box), "bands", {
          opens: { kind: "plug", leaves: 2 },
          // the body's bands, and the broad rubber where the leaves meet
          leafPaint: (b) => {
            const cut = b.x1 < xm ? xm - d.post : xm + d.post;
            const [p, q] = b.x1 < xm ? [{ ...b, x1: cut }, { ...b, x0: cut }] : [{ ...b, x0: cut }, { ...b, x1: cut }];
            for (const [y0, y1, mat] of saloon.bands) if (Math.min(y1, b.y1) - Math.max(y0, b.y0) > 1e-6) t.sidePanel(saloon, mat, s, { ...p, y0: Math.max(y0, b.y0), y1: Math.min(y1, b.y1) }, 0.01, 0.003);
            t.sidePanel(saloon, "rubber", s, q, 0.0115, 0.003);
          },
          leafWork: (clip) => {
            // each leaf's tall light over the line
            for (const side of sides) {
              const xs = [xm + side * (d.post + 0.1), xm + side * (half - 0.12)].sort((p, q) => p - q) as [number, number];
              const c = clip({ x0: xs[0], x1: xs[1], y0: SILL, y1: HEAD });
              if (c) m.scope("light", () => t.window(saloon, s, c, { frame: "rubber", fw: 0.02, round: 0.12, thin: true }));
            }
          },
        });
      })));
      // the GT4's only direction indicators: a side repeater on each section, over the black line
      m.scope("indicator", () => { const x = t.fx(sx(i === 0 ? 2.95 : LENGTH - 2.86)); t.sideLamp(saloon, s, { x0: x - 0.04, x1: x + 0.04, y0: 1.6, y1: 1.78 }); });
    });
    m.scope(e > 0 ? "front end" : "rear end", () => {
      fittings(end);
      m.scope("coupler", () => coupler(t, e, end.x(0.9), t.fx(e > 0 ? 0.07 : 14.63)));
    });
    m.scope("roof equipment", () => {
      // the long resistor housings, their covers' step, the horn
      const [d0, d1] = i === 0 ? [1.75, 9.0] : [9.75, 14.0];
      m.scope("ventilator", () => t.roofBox("roofBox", sx(d0!), sx(d1!), sy(3.12), sy(3.28), 0.56, 0.07));
      m.scope("covers", () => { for (const [p, q] of i === 0 ? [[5.0, 8.6]] : [[10.1, 13.6]]) t.roofBox("black", sx(p!), sx(q!), sy(3.27), sy(3.34), 0.36, 0.03); });
      if (i === 0) {
        m.scope("horn", () => m.rod("roofBox", [t.fx(sx(0.85)), 3.13, 0], [t.fx(sx(0.85)), 3.35, 0], 0.09, 10));
        m.scope("pantographs", () => m.scope("pantograph", () => t.diamond(t.fx(sx(3.35)), 3.275, TRAM_COLLECTOR_TOP, { reach: 1.15, frameZ: 0.4 })));
      }
    });
    m.scope("running gear", () => m.scope("bogie", () => t.tramBogie(GT4_BOGIES[i]!, 1.7, 0.35, t.fy(0.65))));
  };
  const J = joint();
  articulate(t, BODIES.map(([a, b], i) => ({ x0: t.fx(b), x1: t.fx(a), draw: sectionDraw(i) })), t.fy(J.hingeY), J, J.maxBendDeg);
  return m;
}

/** The GT4 from afar (lodTrams.ts): two sections and the joint, as the full rig. */
export function gt4TramLod(): MeshBuilder {
  return tramLod({
    map: GT4_MAP, palette: PALETTE, section: SECTION, body: BODY,
    bodies: BODIES, cabs: [sx(JOIN), sx(LENGTH - JOIN)], main: MAIN, cab: CAB, glass: ["glass"],
    windows: { right: RIGHT.flat(), left: LEFT.flat() },
    roofBoxes: [{ x: [sx(1.75), sx(9.0)], y: [sy(3.12), sy(3.28)], half: 0.56 }, { x: [sx(9.75), sx(14.0)], y: [sy(3.12), sy(3.28)], half: 0.56 }],
    bogies: GT4_BOGIES.map((x) => ({ x, wb: 1.7, r: 0.35, top: 0.65 })),
    joint: joint(),
  }, 200);
}
