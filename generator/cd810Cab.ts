// The cab end of the CD 810 (dmu810.ts), measured from photographs
// (docs/models/recognisable-trains.md, assets/cd-810/PHOTOS.md): the windscreens
// raked back from the sill to a crease under the roof, the roof peak standing near upright
// out over them to the arched crown with the twin top lamps in an oval housing, a
// slight vee in plan; on the lamp band a deep box at each corner with two round
// lamps in broad rims; the recessed buffer beam with its wide buffers, screw
// coupling and hoses, and the apron below it, its lower corners cut away.
//
// Metres; `d` back from the face at the sill, `lat` to the viewer's right.

import type { Vec3 } from "./meshCore.ts";
import type { MaterialSpec } from "./meshBuilder.ts";
import { ngon } from "./meshBuilder.ts";
import { emblem } from "./cd163.ts";
import { strokeText } from "./strokeFont.ts";
import { CabNose, inRoundRect, type NoseLayer, type NoseQuery, type Pt } from "./cabNose.ts";
import type { Car } from "./dmuKit.ts";

export interface Paint810 {
  palette: Record<string, MaterialSpec>;
  /** Horizontal bands of the body's sides, heights in metres. */
  bands: Array<[number, number, string]>;
  /** The cab's sides, ahead of the doors, when they differ from `bands`. */
  cabBands?: Array<[number, number, string]>;
  /** The face from its foot to the crease under the roof peak: [from, to, colour]. */
  face: Array<[number, number, string]>;
  /** The roof peak over the windscreens. */
  cap: string;
  roof: string;
  /** The buffer beam and the apron, and how high the beam's colour reaches between the buffers. */
  apron: string;
  beamTop: number;
  /** The apron's painted lower edge. */
  edge?: string;
  /** The lamp boxes and the lamps' broad rims. */
  housing: string;
  /** The windscreens' rubber, the small reservoir beside the buffer and the rail under the screens. */
  rubber: string;
  bottle: string;
  rail: string;
  /** The face's lettering: the number, its left edge, foot and height; the emblem's height (none: no emblem). */
  text: Array<{ text: string; lat: number; y: number; h: number }>;
  ink: string;
  emblemH?: number;
  emblemY?: number;
  emblemInk?: string;
}

/** The body's crown and the crease between the windscreens and the roof peak. */
export const CROWN = 3.42;
export const EAVE = 3.04;
/** The face upright to the sill, the screens raked back 115 mm, the peak standing 60 mm out over them, near upright. */
export const PROFILE: Pt[] = [[0.7, 0], [1.98, 0], [2.98, 0.115], [EAVE, 0.055], [CROWN, 0.085]];
export const HALF: Pt[] = [[0.7, 1.5], [EAVE, 1.5], [3.14, 1.44], [3.21, 1.3], [3.29, 1.0], [3.372, 0.6], [3.408, 0.3], [CROWN, 0]];
export const CORNER: Pt[] = [[0.7, 0.12], [3.02, 0.12], [3.21, 0.06], [CROWN, 0.02]];
export const ROWS = [0.7, 0.965, 0.98, 1.98, 2.98, EAVE, 3.14, 3.21, 3.29, 3.372, 3.408, CROWN];
/** Where the cab end meets the body, back from the face. */
export const D_JOIN = 0.3;
/** A windscreen's outer edge (its rubber): either side of a narrow post, almost to the corners. */
export const PANE = { inner: 0.035, outer: 1.4, y0: 2.05, y1: 2.965, r: 0.12 };

/** The buffer beam and the apron stand back from the skin above them; the whole face has a slight vee. */
const BEAM = 0.972;
const reshape = (lat: number, y: number, d: number): number => d + 0.035 * Math.max(0, lat - 0.27) + (y < BEAM ? 0.07 : 0);

/** The apron's cut corners: from the full width at 0.7 m to 1.76 m at its foot. */
const APRON: Pt[] = [[0.26, 0.88], [0.7, 1.5]];

/** The lamps: outer red, inner white. */
const LAMP = { y: 1.65, outer: 1.255, inner: 0.965, r: 0.125 };
const BOX = { lat0: 0.79, y0: 1.5, y1: 1.82, out: 0.14 };

const inPane = (q: NoseQuery, s: number, inset: number): boolean => {
  const cx = (PANE.inner + PANE.outer) / 2;
  return !q.side && inRoundRect(s * q.lat, q.y, cx, (PANE.y0 + PANE.y1) / 2, (PANE.outer - PANE.inner) / 2 - inset, (PANE.y1 - PANE.y0) / 2 - inset, PANE.r - inset);
};

function layers(p: Paint810): NoseLayer[] {
  // the face and its rounded corners; behind them the cab side's bands
  const front = (q: NoseQuery) => !q.side;
  const out: NoseLayer[] = (p.cabBands ?? p.bands).map(([y0, y1, mat]): NoseLayer => ({ mat, name: `${mat} side`, inside: (q) => q.side && q.y >= y0 && q.y < y1 }));
  for (const [y0, y1, mat] of p.face) out.push({ mat, name: `front ${mat}`, inside: (q) => front(q) && q.y >= y0 && q.y < y1 });
  out.push(
    { mat: p.apron, name: "beam", inside: (q) => front(q) && q.y < (Math.abs(q.lat) < 1.08 ? p.beamTop : BEAM) },
    { mat: p.roof, name: "roof", inside: (q) => q.y >= EAVE },
    { mat: p.cap, name: "front peak", inside: (q) => Math.abs(q.u) <= 1.6 && q.y >= EAVE - 0.01 },
  );
  for (const [i, s] of [-1, 1].entries()) {
    out.push({ mat: p.rubber, name: `pane ${i + 1} frame`, inside: (q) => inPane(q, s, 0) });
    out.push({ mat: "glass", name: `pane ${i + 1} glass`, inside: (q) => inPane(q, s, 0.035) });
  }
  return out;
}

/** Draws the cab end e with its tip plane (the face at the sill) at model x `xTip`; buffer heads at `xHead`. */
export function cab810(car: Car, e: number, p: Paint810, xTip: number, xHead: number): void {
  const m = car.m;
  /** A model point from (d, y, lat). */
  const at = (d: number, y: number, lat: number): Vec3 => [e * (xTip - d), y, -e * lat];
  const n = new CabNose(m, {
    e, xTip, dJoin: D_JOIN, dSide: 0.29, profile: PROFILE, half: HALF, corner: CORNER, reshape,
    rows: ROWS, base: p.face[0]![2], layers: layers(p), cols: [5, 3, 1, 1], capBottom: "black",
  });
  m.scope("skin", () => n.draw());
  const apron = new CabNose(m, {
    e, xTip, dJoin: 0.45, dSide: 0.32, profile: [[0.26, 0], [0.7, 0]], half: APRON, corner: [[0.26, 0.1], [0.7, 0.12]], reshape,
    rows: [0.26, 0.37, 0.7], base: p.apron, cols: [2, 2, 1, 1], capTop: "black", capBottom: "black",
    layers: p.edge ? [{ mat: p.edge, name: "edge", inside: (q) => q.y < 0.37 }] : [],
  });
  m.scope("plough", () => {
    apron.draw();
    m.scope("back", () => {
      const [a, b, c, d] = [at(0.45, 0.26, -0.88), at(0.45, 0.26, 0.88), at(0.45, 0.7, 1.5), at(0.45, 0.7, -1.5)];
      m.facets("black", [a, b, c, a, c, d], [-e, 0, 0]);
    });
    m.scope("sockets", () => { for (const s of [-1, 1]) apron.plate("black", s * 1.02, 0.63, [[-0.075, -0.055], [0.075, -0.055], [0.075, 0.055], [-0.075, 0.055]], 0.006, 0.01); });
  });
  m.scope("lamps", () => {
    for (const s of [-1, 1])
      m.scope(s < 0 ? "left" : "right", () => {
        // the box stands 0.14 m ahead of the face and runs back round the corner to nothing
        const plan: Array<[number, number]> = [[BOX.lat0, 0.06], [BOX.lat0, -BOX.out], [1.405, -BOX.out], [1.507, 0.02], [1.507, 0.2]];
        m.scope("housing", () => m.slab(p.housing, plan.map(([lat, d]) => at(d, BOX.y1, s * lat)), [0, BOX.y0 - BOX.y1, 0]));
        for (const [name, lat, lens] of [["inner", LAMP.inner, "lampWhite"], ["outer", LAMP.outer, "lampRed"]] as const)
          m.scope(name, () => {
            const disc = (mat: string, r: number, d0: number, d1: number, sides: number) => {
              const ring = ngon(sides, r, Math.PI / sides, -e * s * lat, LAMP.y);
              m.sweep(mat, "x", ring, e * (xTip - d0), ring, e * (xTip - d1));
            };
            m.scope("rim", () => disc(p.housing, LAMP.r, -BOX.out + 0.01, -BOX.out - 0.035, 16));
            m.scope("bezel", () => disc("rubber", 0.1, -BOX.out - 0.03, -BOX.out - 0.045, 16));
            m.scope("lens", () => disc(lens, 0.08, -BOX.out - 0.04, -BOX.out - 0.052, 14));
          });
      });
    m.scope("top", () => {
      const oval = (a: number, b: number): Pt[] => Array.from({ length: 20 }, (_, i): Pt => [a * Math.cos((2 * Math.PI * i) / 20), b * Math.sin((2 * Math.PI * i) / 20)]);
      m.scope("rim", () => n.plate("chrome", 0, 3.215, oval(0.255, 0.135), 0.012, 0.05));
      m.scope("housing", () => n.plate("rubber", 0, 3.215, oval(0.238, 0.118), 0.018, 0.02));
      for (const s of [-1, 1])
        m.scope(s < 0 ? "left" : "right", () => {
          n.plate("chrome", s * 0.112, 3.215, ngon(14, 0.088, 0, 0, 0) as Pt[], 0.026, 0.02, { lat: 0, y: 3.215 });
          n.plate("lampWhite", s * 0.112, 3.215, ngon(14, 0.072, 0, 0, 0) as Pt[], 0.032, 0.01, { lat: 0, y: 3.215 });
        });
    });
  });
  if (p.emblemH) {
    const h = p.emblemH;
    m.scope("emblem", () => n.decal(p.emblemInk ?? p.ink, emblem((-h * 1.5385) / 2, (p.emblemY ?? 1.73) - h / 2, h, false)));
  }
  m.scope("running number", () => {
    for (const t of p.text) n.decal(p.ink, strokeText(t.text, t.lat, t.y, t.h, t.h * 0.54, t.h * 0.2, false, t.h * 0.17));
  });
  // the rail under the windscreens, in two halves along the vee
  m.scope("sill rail", () => { for (const s of [-1, 1]) m.rod(p.rail, at(-0.03, 1.99, s * 0.01), at(0.005, 1.99, s * 1.3), 0.013, 5); });
  m.scope("wipers", () => {
    const f = (lat: number, y: number, off: number): Vec3 => {
      const g = n.frameAt(lat, y);
      return [g.p[0] + g.n[0] * off, g.p[1] + g.n[1] * off, g.p[2] + g.n[2] * off];
    };
    for (const s of [-1, 1]) {
      // a pair of thin arms from the crease toward the middle, the blade upright on them
      for (const k of [0, 0.05]) m.rod("rubber", f(s * (0.72 - k), 2.97, 0.03), f(s * (0.31 - k * 0.4), 2.62 - k * 0.4, 0.03), 0.008, 4);
      m.rod("rubber", f(s * 0.335, 2.84, 0.022), f(s * 0.29, 2.36, 0.022), 0.012, 4);
    }
  });
  buffersAndGear(car, e, p, at, xTip, xHead);
}

/** The buffers' height over the rail. */
const BUFFER_Y = 1.05;

function buffersAndGear(car: Car, e: number, p: Paint810, at: (d: number, y: number, lat: number) => Vec3, xTip: number, xHead: number): void {
  const m = car.m;
  const beam = 0.08;
  m.scope("buffers", () => {
    for (const s of [-1, 1])
      m.scope(s < 0 ? "left" : "right", () => {
        const z = -e * s * 0.875;
        // the wide head: a disc cut flat at its sides, top and bottom
        const head = ([[0.205, -0.08], [0.205, 0.08], [0.14, 0.16], [0.0, 0.18], [-0.14, 0.16], [-0.205, 0.08], [-0.205, -0.08], [-0.14, -0.16], [0.0, -0.18], [0.14, -0.16]] as Pt[]).map(([a, b]): [number, number] => [z + a, BUFFER_Y + b]);
        m.sweep("buffer", "x", head.map(([a, b]): [number, number] => [z + (a - z) * 0.9, BUFFER_Y + (b - BUFFER_Y) * 0.9]), e * xHead, head, e * (xHead - 0.02));
        m.sweep("buffer", "x", head, e * (xHead - 0.02), head, e * (xHead - 0.045), true);
        const shank = ngon(10, 0.085, 0, z, BUFFER_Y);
        m.sweep("rubber", "x", shank, e * (xHead - 0.04), shank, e * (xHead - 0.24));
        const box: Array<[number, number]> = [[z - 0.15, 0.94], [z + 0.15, 0.94], [z + 0.15, 1.16], [z - 0.15, 1.16]];
        m.sweep("rubber", "x", box, e * (xHead - 0.22), box, e * (xTip - 0.12));
      });
  });
  m.scope("coupling", () => {
    // the draw hook, and the screw coupling hanging from it
    m.rod("coupler", at(beam, 1.08, 0), at(-0.24, 1.08, 0), 0.05, 6);
    m.rod("coupler", at(-0.21, 1.17, 0), at(-0.25, 1.0, 0), 0.04, 6);
    for (const s of [-1, 1]) m.rod("coupler", at(-0.2, 1.05, s * 0.065), at(-0.14, 0.82, s * 0.055), 0.018, 5);
    m.rod("coupler", at(-0.14, 0.82, -0.12), at(-0.14, 0.82, 0.12), 0.03, 6);
    for (const s of [-1, 1]) m.rod("coupler", at(-0.14, 0.82, s * 0.055), at(-0.1, 0.56, s * 0.035), 0.018, 5);
    m.rod("coupler", at(-0.1, 0.56, -0.06), at(-0.1, 0.56, 0.06), 0.025, 6);
  });
  // the arm right of the coupling, rounded at its foot
  m.scope("arm", () => {
    const arm: Pt[] = [[0.27, 1.2], [0.27, 0.8], [0.3, 0.745], [0.36, 0.725], [0.42, 0.745], [0.45, 0.8], [0.49, 1.2]];
    m.slab(p.apron, arm.map(([lat, y]) => at(-0.02, y, lat)), [-e * 0.1, 0, 0]);
  });
  m.scope("hoses", () => {
    for (const [lat, red] of [[-0.5, false], [0.58, true]] as const) {
      const pts: Array<[number, number, number]> = [[0.06, 0.98, lat - 0.04], [-0.12, 0.93, lat], [-0.17, 0.74, lat + 0.02], [-0.13, 0.54, lat], [-0.02, 0.38, lat - 0.05]];
      for (let i = 0; i + 1 < pts.length; i++) {
        const [a, b] = [pts[i]!, pts[i + 1]!];
        m.rod(red && i === 0 ? "hoseRed" : "rubber", at(a[0], a[1], a[2]), at(b[0], b[1], b[2]), i === 0 ? 0.035 : 0.027, 6);
      }
      m.rod("hoseRed", at(-0.02, 0.38, lat - 0.05), at(0.03, 0.31, lat - 0.07), 0.036, 6);
    }
  });
  m.scope("reservoir", () => m.rod(p.bottle, at(0.03, 0.89, -1.36), at(0.03, 0.89, -1.1), 0.052, 8));
  // the shunter's grips under the buffers
  m.scope("grips", () => {
    for (const s of [-1, 1]) {
      m.rod(p.apron, at(0.05, 0.97, s * 1.13), at(0.01, 0.77, s * 1.06), 0.013, 5);
      m.rod(p.apron, at(0.01, 0.77, s * 1.06), at(0.01, 0.77, s * 0.68), 0.013, 5);
    }
  });
}
