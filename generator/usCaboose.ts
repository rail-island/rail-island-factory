// Cupola caboose: two steel cupola cabooses measured from photographs
// (assets/us-caboose/SOURCES.md). The livery chooses the car as photographed, at
// one length over the couplers. Along a side, u runs from the viewer's left.
// See docs/models/us-freight.md.
//
// santaFe - Santa Fe Ce-3 999457, side-on at 104 px/m; the camera stands about 18 m
//   off, so heights on the car's centre line come out 8 % higher over eye level than
//   the plain scale gives (crown 3.45, roof walk 3.49, cupola crown 4.53 m). Riveted
//   sides, arched roofs, the cupola flush with the sides near the -x end under its
//   visors, the cross herald beneath it, a red car with white grab irons. The ends as
//   on 999520 and 999543.
// unionPacific - UP 25687, from two photographs; a projective fit along the side
//   (roof 10.14 m, camera 25 m off at 29 degrees) gives the body 8.40 m, the cupola
//   1.72 m, every window and the lettering. Gabled roofs, the cupola centred, black
//   below the sides. The pipe hoops and boards over its ladders, taken off the
//   preserved car, are drawn as on its sisters 25599 and 25590.

import { MeshBuilder, ngon, type MaterialSpec } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { paint } from "./dieselParts.ts";
import { block, side } from "./vehicleParts.ts";
import { decalZ, US_PALETTE } from "./usHoodKit.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { LOD_GLASS, LOD_PALETTE, lodBogie } from "./lodKit.ts";
import {
  cabooseCoupler, coilTruck, crossHerald, endWall, face4, fanUV, leafTruck, onEnd, onSide, pipe, rectUV, ribbonUV, rivet, roofShell, roundUV, shieldHerald, wordUV, type UV,
} from "./usCabooseParts.ts";

export const CABOOSE_PARAMS: readonly ParamSpec[] = [{
  name: "livery", title: "Livery", default: "santaFe",
  values: [{ value: "santaFe", title: "Santa Fe" }, { value: "unionPacific", title: "Union Pacific" }],
}];

/** 36 ft 5 in over the couplers. */
export const CABOOSE_LENGTH = 11.1;
const COUPLER_Y = 0.88;
/** The end sills (the platforms' outer edge), the half width of the sides. */
const SILL = 5.065, H = 1.45;

/** A window: centre u, width, sill and head, corner radius. */
interface CbWindow { u: number; w: number; y0: number; y1: number; r: number }
interface CabooseCar {
  /** |x| of the end walls, the side sheets' bottom, the platform deck. */
  body: number; bottom: number; deck: number;
  /** The main roof: eave, crown, the fascia's depth, the eaves' reach past the sides. */
  eave: number; crown: number; drop: number; reach: number;
  /** Roofs and cupola arched, or gabled. */
  arched: boolean;
  /** The truck centres at +-centre. */
  centre: number;
  cupola: { x0: number; x1: number; eave: number; crown: number; sideDrop: number; endDrop: number; reach: number; window: CbWindow; end: CbWindow };
  /** The right side's windows; the left side has them turned end for end (`turned`) or mirrored across. */
  windows: readonly CbWindow[];
  turned: boolean;
  /** The stove pipe: x, z, top. */
  stack: readonly [number, number, number];
}
interface CabooseLivery {
  car: CabooseCar;
  body: string; roof: string; rail: string; frame: string; step: string; lid: string; rim: string;
  seam: string;
  palette: Record<string, MaterialSpec>;
}

const LIVERIES: Record<string, CabooseLivery> = {
  santaFe: {
    car: {
      body: 4.34, bottom: 0.9, deck: 1.05, eave: 3.22, crown: 3.45, drop: 0.17, reach: 0.06, arched: true, centre: 2.84,
      cupola: { x0: -3.48, x1: -1.74, eave: 4.25, crown: 4.53, sideDrop: 0.08, endDrop: 0.05, reach: 0.05, window: { u: -2.66, w: 0.74, y0: 3.52, y1: 3.96, r: 0.01 }, end: { u: 0.95, w: 0.44, y0: 3.62, y1: 4.07, r: 0.09 } },
      windows: [{ u: -1.44, w: 0.41, y0: 2.0, y1: 2.58, r: 0.07 }, { u: 1.58, w: 0.41, y0: 2.0, y1: 2.58, r: 0.07 }],
      turned: false, stack: [-0.34, -0.3, 4.66],
    },
    body: "cabRed", roof: "cabRoof", rail: "cabWhite", frame: "black", step: "cabRed", lid: "cabRed", rim: "cream", seam: "cabSeam",
    palette: { cabRed: paint("#a62a26"), cabRoof: paint("#8a2622", 0.7), cabSeam: paint("#6f1b19"), cabWhite: paint("#ecebe6"), cabYellow: paint("#ecc436"), heraldRed: paint("#b8321f"), cream: paint("#b9ab90", 0.7) },
  },
  unionPacific: {
    car: {
      body: 4.2, bottom: 0.95, deck: 1.05, eave: 3.1, crown: 3.25, drop: 0.2, reach: 0.07, arched: false, centre: 2.9,
      cupola: { x0: -0.86, x1: 0.86, eave: 4.22, crown: 4.4, sideDrop: 0.18, endDrop: 0.07, reach: 0.06, window: { u: 0, w: 1.06, y0: 3.37, y1: 3.97, r: 0.01 }, end: { u: 0.98, w: 0.58, y0: 3.42, y1: 4.02, r: 0.07 } },
      windows: [{ u: -2.86, w: 0.42, y0: 1.77, y1: 2.36, r: 0.01 }, { u: -1.42, w: 0.34, y0: 1.76, y1: 2.14, r: 0.01 }, { u: 2.75, w: 0.42, y0: 1.75, y1: 2.35, r: 0.01 }],
      turned: true, stack: [2.6, -0.1, 4.68],
    },
    body: "upYellow", roof: "upRed", rail: "upRed", frame: "black", step: "black", lid: "black", rim: "upTrim", seam: "upTrim",
    palette: { upYellow: paint("#f0bf35"), upRed: paint("#c4241f"), upTrim: paint("#c99a24"), upBlue: paint("#1f3a86"), upWhite: paint("#f1f1ec"), upShade: paint("#2b1a14") },
  },
};

/** The sheet's height over z for an eave at z = half: an arc of a circle, or a gable. */
function roofLine(arched: boolean, eave: number, crown: number, half: number): (z: number) => number {
  const rise = crown - eave, R = (half * half + rise * rise) / (2 * rise);
  if (arched) return (z) => crown - R + Math.sqrt(Math.max(0, R * R - z * z));
  return (z) => crown - (rise * Math.min(half, Math.abs(z))) / half;
}
const breaksOf = (arched: boolean, half: number): number[] => (arched ? [-1, -0.76, -0.52, -0.26, 0, 0.26, 0.52, 0.76, 1] : [-1, 0, 1]).map((k) => k * half);
/** Break lines within +-half, with more of them added. */
const within = (zs: readonly number[], half: number, more: readonly number[] = []): number[] =>
  [...new Set([-half, half, ...zs, ...more].filter((z) => Math.abs(z) <= half + 1e-9))].sort((a, b) => a - b);

/** A window on a side: a raised rim, the pane on it. */
function sideWindow(m: MeshBuilder, x: number, w: CbWindow, s: number, rim: string, t: number): void {
  onSide(m, rim, fanUV(roundUV(-w.w / 2 - t, w.w / 2 + t, w.y0 - t, w.y1 + t, w.r + t)), s, H + 0.004, x);
  onSide(m, "glass", fanUV(roundUV(-w.w / 2, w.w / 2, w.y0, w.y1, w.r)), s, H + 0.008, x);
}
function endWindow(m: MeshBuilder, e: number, x: number, z: number, w: CbWindow, rim: string, t: number): void {
  onEnd(m, rim, fanUV(roundUV(-w.w / 2 - t, w.w / 2 + t, w.y0 - t, w.y1 + t, w.r + t)), e, x + 0.004, z);
  onEnd(m, "glass", fanUV(roundUV(-w.w / 2, w.w / 2, w.y0, w.y1, w.r)), e, x + 0.008, z);
}
/** Small stencils, their left edge at u = 0. */
function stencil(text: string, v0: number, h: number): UV[] {
  return strokeText(text, 0, v0, h, h * 0.55, h * 0.25, false, h * 0.17).map(([u, v]): UV => [u, v]);
}
const range = (e: number, a: number, b: number): [number, number] => [Math.min(e * a, e * b), Math.max(e * a, e * b)];

export function caboose(params?: ParamValues): MeshBuilder {
  const l = LIVERIES[resolveParams(CABOOSE_PARAMS, params).livery!]!;
  const c = l.car;
  const m = new MeshBuilder({ ...US_PALETTE, ...l.palette });
  m.scope("underframe", () => underframe(m, l));
  m.scope("platforms", () => {
    for (const e of [1, -1]) platform(m, l, e);
  });
  m.scope("body", () => {
    shell(m, l);
    m.scope("roof", () => roof(m, l));
    m.scope("cupola", () => cupola(m, l));
    for (const s of [-1, 1]) m.scope(s > 0 ? "right side" : "left side", () => sideWall(m, l, s));
    for (const e of [1, -1]) m.scope(e > 0 ? "front end" : "rear end", () => end(m, l, e));
  });
  m.scope("trucks", () => {
    for (const e of [1, -1])
      m.scope(e > 0 ? "front truck" : "rear truck", () => m.bogie(() => {
        if (c.arched) leafTruck(m, e * c.centre, l.lid);
        else coilTruck(m, e * c.centre);
      }));
  });
  for (const e of [1, -1])
    m.scope(e > 0 ? "front coupler" : "rear coupler", () => {
      cabooseCoupler(m, e, SILL, CABOOSE_LENGTH / 2, COUPLER_Y);
      // the train line's angle cock and its hose hanging beside the coupler
      const z = e * 0.4;
      pipe(m, "black", [[e * (SILL - 0.05), 0.74, z], [e * (SILL + 0.2), 0.74, z], [e * (SILL + 0.31), 0.66, z], [e * (SILL + 0.35), 0.5, z], [e * (SILL + 0.36), 0.3, z]], 0.028);
      m.rod("steel", [e * (SILL + 0.36), 0.32, z], [e * (SILL + 0.37), 0.24, z], 0.042, 6);
    });
  return m;
}

/** The side walls with their rounded corners, the end walls with the doors' recesses. */
function shell(m: MeshBuilder, l: CabooseLivery): void {
  const c = l.car, r = 0.06, top = c.eave - c.drop + 0.03;
  const line = roofLine(c.arched, c.eave, c.crown, H + c.reach);
  for (const s of [-1, 1]) {
    face4(m, l.body, [-c.body + r, c.bottom, s * H], [c.body - r, c.bottom, s * H], [c.body - r, top, s * H], [-c.body + r, top, s * H], [0, 0, s]);
    for (const e of [1, -1])
      for (let i = 0; i < 3; i++) {
        const P = (k: number, y: number): Vec3 => {
          const a = (k / 3) * (Math.PI / 2);
          return [e * (c.body - r + r * Math.sin(a)), y, s * (H - r + r * Math.cos(a))];
        };
        const a = ((i + 0.5) / 3) * (Math.PI / 2);
        face4(m, l.body, P(i, c.bottom), P(i + 1, c.bottom), P(i + 1, top), P(i, top), [e * Math.sin(a), 0, s * Math.cos(a)]);
      }
  }
  face4(m, l.frame, [-c.body, c.bottom, -H], [c.body, c.bottom, -H], [c.body, c.bottom, H], [-c.body, c.bottom, H], [0, -1, 0]);
  // the doorway: 0.66 m wide, its leaf set back in the wall
  const d = 0.33, head = c.deck + 1.72;
  for (const e of [1, -1]) {
    const zs = within(breaksOf(c.arched, H + c.reach), H - r, [-d, d]);
    const under = (z: number): number => line(z) - 0.03;
    for (let i = 0; i + 1 < zs.length; i++) {
      const inDoor = zs[i]! >= -d - 1e-9 && zs[i + 1]! <= d + 1e-9;
      endWall(m, l.body, e, c.body, [zs[i]!, zs[i + 1]!], () => (inDoor ? head : c.bottom), under);
    }
    m.scope("doorway", () => {
      const x = e * c.body, xi = e * (c.body - DOOR_IN);
      for (const k of [-1, 1]) face4(m, l.body, [x, c.bottom, k * d], [xi, c.bottom, k * d], [xi, head, k * d], [x, head, k * d], [0, 0, -k]);
      face4(m, l.body, [x, head, -d], [x, head, d], [xi, head, d], [xi, head, -d], [0, -1, 0]);
      face4(m, l.body, [xi, c.bottom, -d], [xi, c.bottom, d], [xi, head, d], [xi, head, -d], [e, 0, 0]);
    });
  }
}
const DOOR_IN = 0.2;

function roof(m: MeshBuilder, l: CabooseLivery): void {
  const c = l.car, cu = c.cupola, half = H + c.reach;
  const line = roofLine(c.arched, c.eave, c.crown, half), breaks = breaksOf(c.arched, half);
  const eaves = { y: line, half, breaks, wall: H, sideDrop: c.drop, endDrop: c.drop, rim: 0.05, mat: l.roof, under: l.body };
  const edge = c.arched ? l.body : l.roof;
  // the sheet stops at the cupola, whose sides stand flush over the car's
  roofShell(m, { ...eaves, edge, x0: -SILL, x1: cu.x0, wall0: -c.body, wall1: cu.x0 });
  roofShell(m, { ...eaves, edge, x0: cu.x1, x1: SILL, wall0: cu.x1, wall1: c.body });
  m.scope("roof seams", () => {
    const n = 10;
    for (let i = 0; i <= n; i++) {
      const x = -SILL + 0.02 + (i / n) * (2 * SILL - 0.04);
      if (x > cu.x0 - 0.1 && x < cu.x1 + 0.1) continue;
      for (let k = 0; k + 1 < breaks.length; k++) {
        const a = breaks[k]!, b = breaks[k + 1]!;
        ridge(m, l.roof, x, [a, line(a)], [b, line(b)], 0.02, 0.022);
      }
    }
  });
  if (c.arched) santaFeWalks(m, l, line);
  else endBoards(m, l, line);
  m.scope("stove pipe", () => {
    const sx = c.stack[0], sz = c.stack[1], top = c.stack[2], foot = line(sz) - 0.05;
    m.emit("smoke", [sx, top, sz], 0.1);
    m.prism("exhaust", ngon(10, 0.14, 0, sx, sz), foot, foot + 0.1);
    m.prism("exhaust", ngon(10, 0.078, 0, sx, sz), foot + 0.1, top - 0.12);
    for (const y of [foot + 0.55, top - 0.36]) m.prism("exhaust", ngon(10, 0.09, 0, sx, sz), y, y + 0.04);
    // the cross tube on its top, open to both sides
    m.tube("exhaust", "z", sx, top - 0.085, 0.085, 0.062, sz - 0.15, sz + 0.15, 10);
    for (const k of [-1, 1]) {
      const z = sz + 0.02 * k;
      m.rod("steel", [sx + k * 0.08, top - 0.3, z], [sx + k * 0.2, line(z) - 0.01, z], 0.007, 3, false);
    }
    if (!c.arched) m.rod("steel", [cu.x1, cu.eave - 0.02, sz], [sx, top - 0.2, sz], 0.009, 4, false);
  });
  if (!c.arched) {
    // the capped vent beside the cupola at each end
    m.scope("vents", () => {
      const z = 1.12, x = -1.35;
      for (const s of [-1, 1]) {
        m.prism(l.roof, ngon(8, 0.06, 0, s * x, s * z), line(z) - 0.03, line(z) + 0.17);
        m.prism(l.roof, ngon(8, 0.09, 0, s * x, s * z), line(z) + 0.17, line(z) + 0.22);
      }
    });
  }
}

/** A low seam cap across the roof from a to b (z, y), w half wide and t high. */
function ridge(m: MeshBuilder, mat: string, x: number, a: readonly [number, number], b: readonly [number, number], w: number, t: number): void {
  const A: Vec3 = [x, a[1] + t, a[0]], B: Vec3 = [x, b[1] + t, b[0]];
  for (const k of [-1, 1]) face4(m, mat, [x + k * w, a[1], a[0]], [x + k * w, b[1], b[0]], B, A, [k, 1, 0]);
  if (Math.abs(a[0]) > 1.4) m.facets(mat, [[x - w, a[1], a[0]], [x + w, a[1], a[0]], A], [0, 0, Math.sign(a[0])]);
  if (Math.abs(b[0]) > 1.4) m.facets(mat, [[x - w, b[1], b[0]], [x + w, b[1], b[0]], B], [0, 0, Math.sign(b[0])]);
}

/** Santa Fe: the steel running board over the crown, the cross boards at the ends and the side boards to the cupola. */
function santaFeWalks(m: MeshBuilder, l: CabooseLivery, line: (z: number) => number): void {
  const c = l.car, cu = c.cupola, y = c.crown + 0.015, t = 0.035;
  m.scope("roof walk", () => {
    const spans: Array<[number, number]> = [[-SILL + 0.02, cu.x0 - 0.02], [cu.x1 + 0.02, SILL - 0.02]];
    for (const [a, b] of spans) {
      for (const z of [-0.19, 0, 0.19]) block(m, l.roof, a, b, y, y + t, z - 0.085, z + 0.085);
      for (let x = a + 0.25; x < b; x += 0.78) for (const s of [-1, 1]) block(m, l.roof, x - 0.03, x + 0.03, line(0.24) - 0.02, y, ...side(s, 0.2, 0.26));
    }
    for (const e of [1, -1])
      for (const s of [-1, 1]) {
        for (const k of [0, 1]) block(m, l.roof, ...range(e, SILL - 0.55 + k * 0.26, SILL - 0.32 + k * 0.26), y, y + t, ...side(s, 0.285, 1.2));
        for (const x of [SILL - 0.48, SILL - 0.14]) block(m, l.roof, ...range(e, x - 0.02, x + 0.02), line(1.12) - 0.02, y, ...side(s, 1.09, 1.12));
      }
    // from the cross boards to the cupola's corner, on angle brackets
    for (const s of [-1, 1]) {
      block(m, l.roof, -SILL + 0.56, cu.x0 - 0.02, y, y + t, ...side(s, 0.95, 1.2));
      for (const x of [-SILL + 0.75, cu.x0 - 0.2]) block(m, l.roof, x - 0.02, x + 0.02, line(1.17) - 0.02, y, ...side(s, 1.13, 1.17));
    }
  });
}

/** Union Pacific: the boards at the head of each ladder, as on 25599. */
function endBoards(m: MeshBuilder, l: CabooseLivery, line: (z: number) => number): void {
  const c = l.car, y = c.crown + 0.05;
  m.scope("end boards", () => {
    for (const e of [1, -1]) {
      for (let i = 0; i < 5; i++) {
        const z = -e * (0.72 - i * 0.24);
        block(m, "walk", ...range(e, SILL - 1.0, SILL - 0.03), y, y + 0.035, z - 0.11, z + 0.11);
      }
      for (const x of [SILL - 0.9, SILL - 0.14]) for (const z of [-0.5, 0.5]) block(m, "walk", ...range(e, x - 0.025, x + 0.025), line(z) - 0.03, y, z - 0.05, z + 0.05);
    }
  });
}

function cupola(m: MeshBuilder, l: CabooseLivery): void {
  const c = l.car, cu = c.cupola, sf = c.arched;
  const half = H + cu.reach;
  const line = roofLine(sf, cu.eave, cu.crown, half), main = roofLine(sf, c.eave, c.crown, H + c.reach);
  const breaks = breaksOf(sf, half);
  const edge = sf ? l.body : l.roof;
  roofShell(m, { y: line, half, breaks, x0: cu.x0 - 0.07, x1: cu.x1 + 0.07, wall: H, wall0: cu.x0, wall1: cu.x1, sideDrop: cu.sideDrop, endDrop: cu.endDrop, mat: l.roof, edge, under: edge });
  const top = cu.eave - cu.sideDrop + 0.02;
  for (const s of [-1, 1]) face4(m, l.body, [cu.x0, c.eave - c.drop + 0.03, s * H], [cu.x1, c.eave - c.drop + 0.03, s * H], [cu.x1, top, s * H], [cu.x0, top, s * H], [0, 0, s]);
  for (const e of [1, -1]) {
    const x = e > 0 ? cu.x1 : cu.x0;
    const zs = within([...breaks, ...breaksOf(sf, H + c.reach)], H);
    endWall(m, l.body, e, e * x, zs, (z) => main(z) - 0.03, (z) => Math.max(line(z) - cu.endDrop + 0.02, 0));
    m.scope("end windows", () => {
      for (const k of [-1, 1]) endWindow(m, e, e * x, k * cu.end.u, cu.end, sf ? l.rim : "upRed", sf ? 0.035 : 0.07);
    });
    if (sf) onEnd(m, l.rail, wordUV("roman", "457", 3.62, 0.4, 0.82, 0.1, 0.03), e, e * x + 0.004, 0);
    else
      m.scope("signal lamps", () => {
        // the two-lens signal beside the window
        const z = -e * 0.3;
        block(m, "upRed", ...range(e, e * x, e * x + 0.1), 3.66, 4.08, z - 0.1, z + 0.1);
        onEnd(m, "black", fanUV(ngon(10, 0.082, 0, 0, 3.97) as UV[]), e, e * x + 0.104, z);
        if (e < 0) onEnd(m, "lampRed", fanUV(ngon(10, 0.058, 0, 0, 3.97) as UV[]), e, e * x + 0.108, z);
        onEnd(m, "black", fanUV(ngon(10, 0.082, 0, 0, 3.78) as UV[]), e, e * x + 0.104, z);
      });
    // the hand rail following the roof over each end
    m.scope("roof rails", () => {
      const xr = x + e * 0.03;
      const pts = within(breaks, half - 0.06).map((z): Vec3 => [xr, line(z) + 0.11, z]);
      pipe(m, sf ? l.body : "upRed", pts, 0.013, 5);
      for (const z of [-0.95, 0, 0.95]) m.rod(sf ? l.body : "upRed", [xr, line(z) - 0.01, z], [xr, line(z) + 0.11, z], 0.011, 4, false);
    });
  }
  m.scope("roof rails", () => {
    for (const s of [-1, 1]) {
      const z = s * (half - 0.06), y = line(z);
      m.rod(sf ? l.body : "upRed", [cu.x0 - 0.03, y + 0.11, z], [cu.x1 + 0.03, y + 0.11, z], 0.013, 5);
      for (const x of [cu.x0 - 0.03, (cu.x0 + cu.x1) / 2, cu.x1 + 0.03]) m.rod(sf ? l.body : "upRed", [x, y - 0.01, z], [x, y + 0.11, z], 0.011, 4, false);
    }
  });
  if (sf) block(m, l.roof, -2.95, -2.3, cu.crown - 0.03, cu.crown + 0.05, -0.33, 0.33);
  else for (const x of [-0.45, 0.45]) for (const k of [-1, 1]) ridge(m, l.roof, x, [Math.min(0, k * half), line(k < 0 ? half : 0)], [Math.max(0, k * half), line(k < 0 ? 0 : half)], 0.02, 0.022);
  for (const s of [-1, 1]) {
    const w = cu.window, x = c.turned ? s * w.u : w.u;
    if (sf)
      m.scope("visor", () => {
        sideWindow(m, x, w, s, l.rail, 0.03);
        decalZ(m, l.rail, s * (H + 0.012), s, x - 0.02, x + 0.02, w.y0, w.y1);
        // the visor over the whole side and the wind wings beside the panes
        const a = cu.x0 + 0.05, b = cu.x1 - 0.08, zo = s * (H + 0.16);
        face4(m, l.body, [a, 4.165, s * H], [b, 4.165, s * H], [b, 4.05, zo], [a, 4.05, zo], [0, 1, s]);
        face4(m, l.seam, [a, 4.13, s * H], [b, 4.13, s * H], [b, 4.015, zo], [a, 4.015, zo], [0, -1, -s]);
        face4(m, l.body, [a, 4.015, zo], [b, 4.015, zo], [b, 4.05, zo], [a, 4.05, zo], [0, 0, s]);
        for (const q of [a, b]) face4(m, l.body, [q, 4.13, s * H], [q, 4.165, s * H], [q, 4.05, zo], [q, 4.015, zo], [q === a ? -1 : 1, 0, 0]);
        for (const k of [-1, 1]) block(m, "cream", x + k * 0.46 - 0.015, x + k * 0.46 + 0.015, 3.49, 3.99, ...side(s, H, H + 0.13));
        for (const y of [3.47]) decalZ(m, l.seam, s * (H + 0.004), s, cu.x0 + 0.05, cu.x1 - 0.08, y - 0.006, y + 0.006);
      });
    else {
      // one wide window in its red frame, its two sliding panes meeting in a thin bar
      sideWindow(m, x, w, s, "upRed", 0.055);
      decalZ(m, "steel", s * (H + 0.012), s, x - 0.009, x + 0.009, w.y0, w.y1);
    }
    decalZ(m, l.seam, s * (H + 0.004), s, cu.x0 + 0.01, cu.x1 - 0.01, c.eave - 0.02, c.eave - 0.008);
  }
  if (sf)
    m.scope("cupola ladder", () => {
      // up the inner end beside the near window
      for (const z of [0.42, 0.7]) m.rod(l.body, [cu.x1 + 0.1, 3.38, z], [cu.x1 + 0.1, 4.55, z], 0.018, 5);
      for (const y of [3.65, 3.9, 4.15, 4.4]) m.rod(l.body, [cu.x1 + 0.1, y, 0.42], [cu.x1 + 0.1, y, 0.7], 0.013, 4, false);
      for (const z of [0.42, 0.7]) m.rod(l.body, [cu.x1, 3.8, z], [cu.x1 + 0.1, 3.8, z], 0.012, 4, false);
    });
}

function sideWall(m: MeshBuilder, l: CabooseLivery, s: number): void {
  const c = l.car, sf = c.arched;
  const xOf = (u: number): number => (c.turned ? s * u : u);
  m.scope("windows", () => {
    for (const w of c.windows) sideWindow(m, xOf(w.u), w, s, l.rim, sf ? 0.035 : 0.03);
  });
  const z = H + 0.004;
  if (sf) {
    const hx = -2.96, R = 0.905, hy = 2.165;
    m.scope("herald", () => {
      onSide(m, "cabYellow", crossHerald(hy, R), s, z, hx);
      onSide(m, "heraldRed", wordUV("herald", "Santa Fe", hy - 0.19, 0.42, 1.56, 0.06), s, z + 0.004, hx);
    });
    m.scope("stripe", () => {
      // the belt stripe, broken by the herald
      const reach = Math.sqrt(R * R - (hy - 1.84) * (hy - 1.84)) - 0.01;
      for (const [a, b] of [[-4.24, hx - reach], [hx + reach, 4.24]] as Array<[number, number]>) decalZ(m, "cabYellow", s * z, s, a, b, 1.805, 1.87);
    });
    m.scope("lettering", () => {
      onSide(m, l.rail, wordUV("roman", "ATSF", 1.49, 0.245, 1.21, 0.1), s, z, -0.04);
      onSide(m, l.rail, wordUV("roman", "999457", 1.155, 0.21, 1.35, 0.1), s, z, -0.06);
      // at the cupola end CE-3, at the other NE; the weight beyond the middle
      const small = (text: string, x0: number, y: number, h: number): void => {
        const w = strokeWidth(text, h * 0.55, h * 0.25);
        onSide(m, l.rail, stencil(text, y, h), s, z, s > 0 ? x0 : x0 + w);
      };
      small("CE-3", -4.08, 1.0, 0.1);
      small("NE", 3.92, 1.0, 0.09);
      small("LT.WT. 62500", 1.6, 1.0, 0.055);
      small("2 INCH H.F. COMP SHOES", -3.5, 0.98, 0.045);
      small("2 INCH H.F. COMP SHOES", 2.8, 0.98, 0.045);
    });
    m.scope("rivets", () => {
      const clear = (x: number, y: number): boolean => Math.hypot(x - hx, y - hy) > R + 0.03;
      for (const x of [-4.2, -1.05, 0.7, 2.5, 4.2]) {
        decalZ(m, l.seam, s * (H + 0.003), s, x - 0.005, x + 0.005, 1.0, 1.8);
        decalZ(m, l.seam, s * (H + 0.003), s, x - 0.005, x + 0.005, 1.875, 3.04);
        for (let y = 1.02; y < 3.03; y += 0.125) if (Math.abs(y - 1.84) > 0.06) for (const k of Math.abs(x) > 4 ? [0] : [-1, 1]) if (clear(x, y)) rivet(m, l.body, x + k * 0.035, y, s, H);
      }
      for (let x = -4.1; x < 4.15; x += 0.14) if (clear(x, 0.94)) rivet(m, l.body, x, 0.935, s, H);
      for (let x = -4.13; x < 4.15; x += 0.14) if (clear(x, 1.9)) rivet(m, l.body, x, 1.9, s, H);
    });
  } else {
    m.scope("seams", () => {
      for (const u of [-3.45, -2.1, -0.95, 0.95, 2.3, 3.5]) decalZ(m, l.seam, s * (H + 0.002), s, xOf(u) - 0.004, xOf(u) + 0.004, 0.97, 2.9);
    });
    m.scope("lettering", () => {
      // red letters with a black edge at their lower left
      const words: Array<[string, number, number, number, number]> = [["UNION PACIFIC", -0.04, 2.44, 0.36, 4.1], ["UP 25687", -0.1, 1.19, 0.36, 2.42]];
      for (const [text, u, y, h, w] of words) {
        onSide(m, "upShade", wordUV("block", text, y - 0.007, h, w, 0.24, 0.012), s, z, xOf(u) - s * 0.008);
        onSide(m, "upRed", wordUV("block", text, y, h, w, 0.24), s, z + 0.004, xOf(u));
      }
      // the consolidated stencil panel
      onSide(m, "upWhite", rectUV(-0.17, 0.17, 1.16, 1.44), s, z, xOf(3.62));
      for (const k of [-1, 1]) onSide(m, "black", rectUV(k < 0 ? -0.15 : 0.01, k < 0 ? -0.01 : 0.15, 1.18, 1.42), s, z + 0.004, xOf(3.62));
      onSide(m, "upWhite", [...rectUV(-0.13, -0.03, 1.33, 1.345), ...rectUV(-0.13, -0.03, 1.27, 1.285), ...rectUV(0.03, 0.13, 1.33, 1.345)], s, z + 0.008, xOf(3.62));
    });
    m.scope("shield", () => {
      const art = shieldHerald(1.61, 0.72);
      const x = xOf(-2.14);
      onSide(m, "upWhite", art.white, s, z, x);
      onSide(m, "upBlue", art.blue, s, z + 0.004, x);
      onSide(m, "upRed", art.red, s, z + 0.004, x);
      onSide(m, "upWhite", art.text, s, z + 0.008, x);
    });
  }
  // the grab irons sweeping down from each corner to the side sheet's foot
  m.scope("grab irons", () => {
    const zo = s * (H + 0.055);
    const pts: Array<[number, number]> = sf ? [[4.2, 1.84], [4.18, 1.66], [4.1, 1.45], [3.97, 1.26], [3.8, 1.09], [3.6, 0.97]] : [[4.1, 1.88], [4.08, 1.6], [4.0, 1.33], [3.86, 1.14], [3.68, 1.04], [3.48, 1.02]];
    for (const e of [1, -1]) {
      pipe(m, l.rail, pts.map(([x, y]): Vec3 => [e * x, y, zo]), 0.016);
      for (const p of [pts[0]!, pts[pts.length - 1]!]) m.rod(l.rail, [e * p[0], p[1], s * (H - 0.01)], [e * p[0], p[1], zo], 0.016, 5, false);
    }
  });
}

/** What stands on an end wall: door, windows, number, grab irons, lamps. */
function end(m: MeshBuilder, l: CabooseLivery, e: number): void {
  const c = l.car, sf = c.arched, x = c.body, xd = c.body - DOOR_IN, head = c.deck + 1.72;
  m.scope("door", () => {
    endWindow(m, e, xd, 0, { u: 0, w: 0.36, y0: c.deck + 0.92, y1: c.deck + 1.56, r: 0.03 }, sf ? l.rail : "upTrim", 0.03);
    if (!sf) onEnd(m, "upTrim", rectUV(-0.18, 0.18, c.deck + 1.23, c.deck + 1.26), e, xd + 0.012, 0);
    onEnd(m, l.seam, [...ribbonUV([[-0.2, c.deck + 0.1], [-0.2, c.deck + 0.76], [0.2, c.deck + 0.76], [0.2, c.deck + 0.1], [-0.2, c.deck + 0.1]], 0.014)], e, xd + 0.004, 0);
    m.rod("steel", [e * xd, c.deck + 0.84, 0.25], [e * (xd + 0.07), c.deck + 0.84, 0.25], 0.02, 6);
    block(m, sf ? l.body : "walk", ...range(e, xd, x + 0.01), c.deck - 0.04, c.deck + 0.015, -0.325, 0.325);
    onEnd(m, l.seam, ribbonUV([[-0.37, c.bottom + 0.2], [-0.37, head + 0.04], [0.37, head + 0.04], [0.37, c.bottom + 0.2]], 0.014), e, x + 0.003, 0);
  });
  if (sf) {
    onEnd(m, l.rail, wordUV("roman", "999457", head + 0.09, 0.14, 0.62, 0.12), e, x + 0.004, 0);
    // the look-out slot beside the door
    onEnd(m, l.rail, rectUV(0.45, 0.61, 2.12, 2.42), e, x + 0.004, 0);
    onEnd(m, "glass", rectUV(0.47, 0.59, 2.14, 2.4), e, x + 0.008, 0);
  } else
    m.scope("end windows", () => {
      for (const k of [-1, 1]) {
        const z = k * 0.9;
        endWindow(m, e, x, z, { u: 0, w: 0.4, y0: 1.9, y1: 2.5, r: 0.07 }, "upTrim", 0.035);
        for (const y of [2.08, 2.31]) m.rod("upYellow", [e * (x + 0.03), y, z - 0.25], [e * (x + 0.03), y, z + 0.25], 0.011, 4);
      }
    });
  m.scope("grab irons", () => {
    const xo = e * (x + 0.07);
    for (const k of [-1, 1]) {
      if (sf) {
        pipe(m, l.rail, [[e * x, 2.28, k * 1.16], [xo, 2.3, k * 1.16], [xo, 2.7, k * 1.16], [e * x, 2.72, k * 1.16]], 0.016);
        pipe(m, l.rail, [[e * x, 1.97, k * 0.44], [xo, 1.97, k * 0.48], [xo, 1.97, k * 1.2], [xo, 1.9, k * 1.28], [xo, 1.14, k * 1.28], [e * x, 1.12, k * 1.28]], 0.016);
      } else {
        pipe(m, l.rail, [[e * x, 2.76, k * 0.78], [xo, 2.76, k * 0.78], [xo, 2.76, k * 1.18], [e * x, 2.76, k * 1.18]], 0.016);
        pipe(m, l.rail, [[e * x, 1.76, k * 0.5], [xo, 1.76, k * 0.54], [xo, 1.76, k * 1.22], [xo, 1.62, k * 1.28], [e * x, 1.6, k * 1.28]], 0.014);
      }
    }
  });
  m.scope("lamps", () => {
    // the shaded platform lamps under the canopy
    for (const k of [-1, 1]) {
      const px = e * (x + 0.28), pz = k * 1.2, y = c.eave - c.drop + 0.02;
      m.rod(l.body, [px, y + 0.12, pz], [px, y - 0.06, pz], 0.012, 4, false);
      m.loft(c.arched ? l.body : "upRed", ngon(8, 0.1, 0, px, pz), y - 0.16, ngon(8, 0.03, 0, px, pz), y - 0.06);
      m.cap("steel", ngon(8, 0.095, 0, px, pz), y - 0.155, false);
    }
    // the marker on the canopy's edge beside the ladder: white ahead, red behind
    const z = e * 0.12, y = roofLine(sf, c.eave, c.crown, H + c.reach)(z) - 0.1;
    m.sweep("black", "x", ngon(10, 0.1, 0, z, y), e > 0 ? SILL - 0.02 : -SILL - 0.06, ngon(10, 0.1, 0, z, y), e > 0 ? SILL + 0.06 : -SILL + 0.02);
    onEnd(m, e > 0 ? "lampHead" : "lampRed", fanUV(ngon(10, 0.08, 0, 0, y) as UV[]), e, SILL + 0.064, z);
  });
}

/** An end platform: deck, end beam, steps, railings, ladder and brake stand. Seen from outside, the ladder stands left of the middle, the brake at the right. */
function platform(m: MeshBuilder, l: CabooseLivery, e: number): void {
  const c = l.car, sf = c.arched, deck = c.deck;
  const inner = c.body + 0.035, outer = SILL - 0.1;
  m.scope("deck", () => {
    block(m, sf ? l.body : "walk", ...range(e, c.body - 0.02, outer), deck - 0.05, deck, -1.03, 1.03);
    block(m, sf ? l.body : "walk", ...range(e, outer, SILL - 0.001), deck - 0.05, deck + 0.001, -1.43, 1.43);
    // the end beam, deep over the coupler and cut away toward the corners
    const beam: Array<[number, number]> = [[-1.42, 0.86], [-0.6, 0.68], [0.6, 0.68], [1.42, 0.86], [1.42, deck - 0.05], [-1.42, deck - 0.05]];
    m.sweep(sf ? l.body : l.frame, "x", beam, e > 0 ? SILL - 0.08 : -SILL, beam, e > 0 ? SILL : -SILL + 0.08);
    for (const s of [-1, 1]) block(m, l.frame, ...range(e, c.body - 0.3, SILL - 0.08), 0.72, deck - 0.05, ...side(s, 0.3, 0.38));
    if (sf) for (const k of [-1, 1]) {
      const w = strokeWidth("KEEP OFF", 0.045, 0.02);
      onEnd(m, l.rail, stencil("KEEP OFF", 0.9, 0.07).map(([u, v]): UV => [u - w / 2, v]), e, SILL + 0.004, k * 0.95);
    }
  });
  for (const s of [-1, 1]) m.scope("steps", () => steps(m, l, e, s, inner, outer + 0.03));
  m.scope("railings", () => {
    const xr = e * (SILL - 0.045);
    for (const k of [-1, 1]) {
      const zc = k * 1.39;
      if (sf) {
        // a pipe from the ladder (or the brake) out to the corner and down to the deck
        const zi = k * e < 0 ? k * 0.55 : k * 0.86;
        pipe(m, l.rail, [[xr, 2.07, zi], [xr, 2.07, zc - k * 0.1], [xr, 2.04, zc - k * 0.03], [xr, 1.97, zc], [xr, deck - 0.02, zc]], 0.019);
      } else {
        // the corner post up to the canopy, the rail and its post
        m.rod(l.rail, [xr, deck - 0.02, zc], [xr, c.eave - c.drop + 0.03, zc], 0.02, 6, false);
        const zi = k * e < 0 ? k * 0.55 : k * 0.86;
        m.rod(l.rail, [xr, 1.97, zi], [xr, 1.97, zc], 0.018, 6, false);
        m.rod(l.rail, [xr, 1.5, zi], [xr, 1.5, zc], 0.015, 5, false);
        m.rod(l.rail, [xr, deck - 0.02, k * (k * e < 0 ? 0.98 : 1.08)], [xr, 1.97, k * (k * e < 0 ? 0.98 : 1.08)], 0.018, 6, false);
      }
    }
    // the lower rail between the ladder and the brake stand
    m.rod(l.rail, [xr, 1.9, -e * 0.1], [xr, 1.9, e * 0.62], 0.016, 5, false);
  });
  m.scope("ladder", () => ladder(m, l, e));
  m.scope("hand brake", () => {
    const z = e * 0.74, x = SILL - 0.1;
    const box: Array<[number, number]> = [[z - 0.13, 1.66], [z + 0.13, 1.66], [z + 0.13, 2.0], [z + 0.07, 2.09], [z - 0.07, 2.09], [z - 0.13, 2.0]];
    m.sweep(l.body === "cabRed" ? l.body : "upRed", "x", box, e > 0 ? x - 0.08 : -x - 0.08, box, e > 0 ? x + 0.08 : -x + 0.08);
    const red = sf ? l.body : "upRed";
    for (const k of [-1, 1]) {
      // two channel legs, set back at the foot
      block(m, red, ...range(e, x - 0.06, x + 0.06), 1.42, 1.7, z + k * 0.11 - 0.025, z + k * 0.11 + 0.025);
      const leg: Array<[number, number]> = [[e * (x - 0.05), deck - 0.02], [e * (x + 0.09), deck - 0.02], [e * (x + 0.06), 1.42], [e * (x - 0.06), 1.42]];
      m.sweep(red, "z", e > 0 ? leg : leg.reverse(), z + k * 0.11 - 0.025, leg, z + k * 0.11 + 0.025);
    }
    m.rod("steel", [e * x, deck, z], [e * x, 1.68, z], 0.018, 5, false);
    // the spoked wheel on its dished hub, facing the platform
    const xw = x - 0.17, yw = 1.9;
    m.rod(red, [e * (x - 0.07), yw, z], [e * (xw - 0.02), yw, z], 0.05, 8);
    m.tube(red, "x", z, yw, 0.25, 0.215, e * xw - 0.014, e * xw + 0.014, 16);
    for (let t = 0; t < 5; t++) {
      const a = Math.PI / 2 + (t * 2 * Math.PI) / 5;
      m.rod(red, [e * xw, yw, z], [e * xw, yw + Math.sin(a) * 0.22, z + Math.cos(a) * 0.22], 0.013, 4, false);
    }
  });
}

/** The corner steps: treads between two thin side plates, spreading outward to the lowest. */
function steps(m: MeshBuilder, l: CabooseLivery, e: number, s: number, a: number, b: number): void {
  const sf = l.car.arched, deck = l.car.deck;
  // [tread's top, its outer edge], from the deck down
  const treads: Array<[number, number]> = sf ? [[0.79, 1.25], [0.53, 1.36], [0.27, 1.47]] : [[0.79, 1.23], [0.53, 1.35], [0.27, 1.47]];
  const plate = (x: number, q: Array<[number, number]>): void => {
    const ring = q.map(([z, y]): [number, number] => [s * z, y]);
    const x0 = e * x - 0.011, x1 = e * x + 0.011;
    m.sweep(l.step, "x", s > 0 ? ring : ring.reverse(), x0, ring, x1);
  };
  const raked: Array<[number, number]> = [[1.22, 0.235], [1.485, 0.235], [1.485, 0.3], [1.16, deck - 0.05], [0.93, deck - 0.05]];
  if (sf) for (const x of [a, b]) plate(x, raked);
  else {
    // Union Pacific: the outer plate a triangle from the beam to the lowest tread, the inner one a strip down the corner
    plate(b, [[1.22, 0.235], [1.46, 0.235], [1.46, deck - 0.05], [0.85, deck - 0.05]]);
    plate(a, [[1.2, 0.235], [1.46, 0.235], [1.46, deck - 0.05], [1.12, deck - 0.05]]);
  }
  const x = range(e, a + 0.012, b - 0.012), tread = sf ? l.body : "walk";
  treads.forEach(([y, zo]) => {
    block(m, tread, ...x, y - 0.028, y, ...side(s, zo - 0.25, zo - 0.012));
    block(m, sf ? l.rail : "walk", ...x, y - 0.034, y + 0.003, ...side(s, zo - 0.012, zo));
  });
  if (sf) block(m, l.rail, ...x, deck - 0.05, deck + 0.003, ...side(s, 1.031, 1.045));
  // the upper risers; the lowest step is open to the truck
  const riser = (z: number, y0: number, y1: number): void => block(m, l.step, ...x, y0, y1, ...side(s, z, z + 0.01));
  riser(1.0, 0.79, deck - 0.051);
  riser(1.11, 0.53, 0.762);
}

/** The ladder on the end beam, its rails carried over the canopy's edge as pipe hoops down to the roof. */
function ladder(m: MeshBuilder, l: CabooseLivery, e: number): void {
  const c = l.car, sf = c.arched, foot = c.deck - 0.05, mat = sf ? l.body : "upRed";
  const x = SILL + 0.035, z0 = -e * 0.12, z1 = -e * 0.54, roofY = c.crown + 0.05;
  for (const z of [z0, z1]) block(m, mat, ...range(e, x - 0.03, x + 0.03), foot, roofY, z - 0.014, z + 0.014);
  for (let y = foot + 0.3; y < roofY - 0.05; y += 0.33) m.rod(mat, [e * x, y, z0], [e * x, y, z1], 0.014, 5, false);
  for (const z of [z0, z1]) block(m, mat, ...range(e, SILL - 0.01, x - 0.03), 1.0, 1.04, z - 0.02, z + 0.02);
  const at = (d: number, y: number, z: number): Vec3 => [e * (x - d), y, z];
  if (sf) {
    // both rails curve over and lean back to the cross boards
    for (const z of [z0, z1])
      pipe(m, l.rail, [at(0, roofY - 0.02, z), at(0, 3.92, z), at(0.03, 4.05, z), at(0.1, 4.12, z), at(0.19, 4.1, z), at(0.26, 4.0, z), at(0.52, c.crown + 0.04, z)], 0.019);
  } else {
    // the far rail a plain hoop, the near one run back level with a looped end and its own post
    pipe(m, "upRed", [at(0, roofY - 0.02, z0), at(0, 3.84, z0), at(0.06, 3.96, z0), at(0.17, 4.02, z0), at(0.3, 3.97, z0), at(0.37, 3.84, z0), at(0.38, c.crown + 0.08, z0)], 0.019);
    pipe(m, "upRed", [at(0, roofY - 0.02, z1), at(0, 3.95, z1), at(0.05, 4.06, z1), at(0.15, 4.12, z1), at(0.76, 4.12, z1), at(0.84, 4.07, z1), at(0.84, 3.98, z1), at(0.76, 3.92, z1), at(0.64, 3.82, z1)], 0.019);
    block(m, "upRed", ...range(e, x - 0.66, x - 0.62), c.crown + 0.07, 4.12, z1 - 0.02, z1 + 0.02);
  }
}

/** Sills, bolsters, and the boxes, tanks and brake gear hung below. */
function underframe(m: MeshBuilder, l: CabooseLivery): void {
  const c = l.car, sf = c.arched, b = c.bottom;
  block(m, l.frame, -SILL + 0.09, SILL - 0.09, 0.6, b + 0.02, -0.2, 0.2);
  for (const e of [1, -1]) block(m, l.frame, e * c.centre - 0.2, e * c.centre + 0.2, 0.72, b + 0.02, -1.2, 1.2);
  for (const x of [-1.35, -0.45, 0.45, 1.35]) block(m, l.frame, x - 0.05, x + 0.05, 0.72, b + 0.02, -1.3, 1.3);
  if (sf) {
    for (const s of [-1, 1]) {
      block(m, l.frame, -c.body + 0.03, c.body - 0.03, 0.78, b + 0.02, ...side(s, H - 0.14, H - 0.06));
      // the side sheet's tabs over the trucks and boxes
      m.scope("tabs", () => { for (const [x0, x1] of [[-4.33, -4.1], [-3.07, -2.63], [-1.05, -0.8], [1.0, 1.24], [2.72, 3.14], [4.1, 4.33]] as Array<[number, number]>) block(m, l.body, x0, x1, 0.855, b + 0.005, ...side(s, H - 0.03, H - 0.002)); });
      m.scope("equipment box", () => {
        block(m, l.body, -0.7, 0.34, 0.27, b, ...side(s, 0.72, 1.36));
        block(m, l.body, -0.74, 0.38, 0.83, 0.87, ...side(s, 0.7, 1.383));
        onSide(m, l.seam, ribbonUV([[-0.42, 0.33], [0.42, 0.33], [0.42, 0.78], [-0.42, 0.78], [-0.42, 0.33]], 0.014), s, 1.364, -0.18);
        for (const x of [-0.52, -0.18, 0.16]) decalZ(m, l.seam, s * 1.364, s, x - 0.006, x + 0.006, 0.34, 0.77);
        for (const x of [-0.45, 0.09]) block(m, l.body, x - 0.03, x + 0.03, 0.55, 0.62, ...side(s, 1.36, 1.385));
      });
    }
    m.scope("brake gear", () => {
      // the reservoir across the car with its strap, the valve on its bracket, the small cock
      const res = ngon(14, 0.19, 0, 0.64, 0.6);
      m.sweep(l.body, "z", res, -1.28, res, 1.28);
      for (const s of [-1, 1]) {
        block(m, l.body, 0.58, 0.7, 0.6, b, ...side(s, 1.281, 1.3));
        block(m, l.body, 1.28, 1.45, 0.62, b, ...side(s, 1.05, 1.15));
        block(m, l.body, 1.1, 1.58, 0.44, 0.62, ...side(s, 0.98, 1.18));
        for (const x of [1.15, 1.54]) m.sweep(l.body, "z", ngon(8, 0.08, 0, x, 0.53), s * 1.18, ngon(8, 0.07, 0, x, 0.53), s * 1.25);
        const cock = ngon(8, 0.075, 0, -1.3, 0.77);
        m.sweep(l.body, "z", cock, s * 1.1, cock, s * 1.28);
      }
    });
  } else {
    for (const s of [-1, 1]) {
      // the deep black side sill, with its jacking pads
      block(m, l.frame, -c.body + 0.01, c.body - 0.01, 0.75, b - 0.002, ...side(s, H - 0.12, H - 0.02));
      for (const x of [-1.9, -0.95, 0.95, 1.9]) block(m, l.frame, x - 0.11, x + 0.11, 0.66, 0.78, ...side(s, H - 0.05, H - 0.015));
      m.scope("battery box", () => {
        block(m, l.frame, ...range(s, -1.55, -0.2), 0.3, 0.76, ...side(s, 0.62, 1.3));
        for (const u of [-1.2, -0.87, -0.54]) decalZ(m, "louvre", s * 1.304, s, s * u - 0.12, s * u + 0.12, 0.36, 0.68);
      });
    }
    m.scope("brake gear", () => {
      const res = ngon(12, 0.2, 0, 0.72, 0.56);
      m.sweep(l.frame, "x", res, 0.1, res, 1.3);
      const cyl = ngon(10, 0.15, 0, -0.75, 0.58);
      m.sweep(l.frame, "x", cyl, 0.2, cyl, 0.85);
      block(m, l.frame, 1.42, 1.75, 0.42, 0.74, 0.85, 1.2);
      block(m, l.frame, -1.75, -1.42, 0.42, 0.74, -1.2, -0.85);
    });
  }
  m.scope("brake rods", () => {
    for (const s of [-1, 1]) m.rod("spring", [-1.95, 0.52, s * 0.42], [1.95, 0.52, s * 0.42], 0.018, 5);
    for (const e of [1, -1]) m.rod("spring", [e * 1.95, 0.52, e * 0.42], [e * (SILL - 0.1), 0.66, e * 0.5], 0.015, 4, false);
  });
}

// ---------------------------------------------------------------------------

/** The distant model, drawn from the same measures: the body between its platforms, the roof carried over them, the cupola at its place, every side window, trucks and steps. */
export function cabooseLod(params?: ParamValues): MeshBuilder {
  const l = LIVERIES[resolveParams(CABOOSE_PARAMS, params).livery!]!;
  const c = l.car, cu = c.cupola, sf = c.arched, low = c.eave - c.drop, B = c.body;
  const m = new MeshBuilder({ ...LOD_PALETTE, ...US_PALETTE, ...l.palette });
  const edge = sf ? l.body : l.roof;
  // an end or a roof's gable: half widths by height, as quads
  const across = (mat: string, x: number, e: number, rows: ReadonlyArray<readonly [number, number]>): void => {
    for (let i = 0; i + 1 < rows.length; i++) {
      const a = rows[i]!, b = rows[i + 1]!;
      if (b[1] < 1e-6) m.facets(mat, [[x, a[0], -a[1]], [x, a[0], a[1]], [x, b[0], 0]], [e, 0, 0]);
      else face4(m, mat, [x, a[0], -a[1]], [x, a[0], a[1]], [x, b[0], b[1]], [x, b[0], -b[1]], [e, 0, 0]);
    }
  };
  const pane = (x: number, w: CbWindow, s: number): void => decalZ(m, LOD_GLASS, s * (H + 0.02), s, x - w.w / 2, x + w.w / 2, w.y0, w.y1);
  m.scope("body", () => {
    const bands: Array<[number, number, string]> = sf ? [[c.bottom, 1.79, l.body], [1.79, 1.89, "cabYellow"], [1.89, low, l.body]] : [[c.bottom, low, l.body]];
    for (const s of [-1, 1]) {
      for (const [a, b, mat] of bands) face4(m, mat, [-B, a, s * H], [B, a, s * H], [B, b, s * H], [-B, b, s * H], [0, 0, s]);
      for (const w of c.windows) pane(c.turned ? s * w.u : w.u, w, s);
    }
    for (const e of [1, -1]) across(l.body, e * B, e, [[c.bottom, H], [low, H]]);
  });
  m.scope("roof", () => {
    const Z = H + c.reach;
    for (const s of [-1, 1]) {
      face4(m, edge, [-SILL, low, s * Z], [SILL, low, s * Z], [SILL, c.eave, s * Z], [-SILL, c.eave, s * Z], [0, 0, s]);
      face4(m, l.roof, [-SILL, c.eave, s * Z], [SILL, c.eave, s * Z], [SILL, c.crown, 0], [-SILL, c.crown, 0], [0, 1, 0]);
    }
    for (const e of [1, -1]) {
      across(edge, e * SILL, e, [[low, Z], [c.eave, Z], [c.crown, 0]]);
      face4(m, l.body, [e * B, low, -Z], [e * B, low, Z], [e * SILL, low, Z], [e * SILL, low, -Z], [0, -1, 0]);
    }
  });
  m.scope("cupola", () => {
    const y0 = c.eave - 0.15, z = H + 0.012, Z = H + c.reach + 0.01;
    for (const s of [-1, 1]) {
      // Santa Fe's side in one plate; Union Pacific's under its red fascia
      const top = sf ? cu.eave : cu.eave - cu.sideDrop, zt = sf ? z : Z;
      face4(m, l.body, [cu.x0, sf ? y0 : low, s * Z], [cu.x1, sf ? y0 : low, s * Z], [cu.x1, top, s * zt], [cu.x0, top, s * zt], [0, 0, s]);
      if (!sf) face4(m, l.roof, [cu.x0, top, s * zt], [cu.x1, top, s * zt], [cu.x1, cu.eave, s * z], [cu.x0, cu.eave, s * z], [0, 0, s]);
      face4(m, l.roof, [cu.x0, cu.eave, s * z], [cu.x1, cu.eave, s * z], [cu.x1, cu.crown, 0], [cu.x0, cu.crown, 0], [0, 1, 0]);
      const w = cu.window;
      decalZ(m, LOD_GLASS, s * (Z + 0.02), s, w.u - w.w / 2, w.u + w.w / 2, w.y0, w.y1);
    }
    for (const e of [1, -1]) across(l.body, e > 0 ? cu.x1 : cu.x0, e, sf ? [[y0, Z], [cu.eave, z], [cu.crown, 0]] : [[y0, Z], [cu.eave - cu.sideDrop, Z], [cu.eave, z], [cu.crown, 0]]);
  });
  m.scope("platforms", () => {
    // each platform with its steps as one block, its deck in the car's colour
    for (const e of [1, -1]) {
      const a = e * B, b = e * SILL, y0 = 0.55, y1 = c.deck, Z = H - 0.02;
      const mat = sf ? l.body : l.frame;
      face4(m, mat, [b, y0, -Z], [b, y0, Z], [b, y1, Z], [b, y1, -Z], [e, 0, 0]);
      face4(m, sf ? l.body : "walk", [a, y1, -Z], [a, y1, Z], [b, y1, Z], [b, y1, -Z], [0, 1, 0]);
      for (const s of [-1, 1]) face4(m, mat, [a, y0, s * Z], [b, y0, s * Z], [b, y1, s * Z], [a, y1, s * Z], [0, 0, s]);
    }
  });
  m.scope("running gear", () => {
    for (const e of [1, -1]) lodBogie(m, e * c.centre, 1.25, c.bottom);
  });
  return m;
}
