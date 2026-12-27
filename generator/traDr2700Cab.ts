// The ends of the TRA DR2700 (traDr2700.ts), measured through the solved cameras of the photographs
// (assets/tra-dr2700/SOURCES.md). Metres: d behind the end face, lat from the centre line, the viewer's
// right positive, y over the rail:
//   an upright flat face, body foot 0.885, corners rounded over 0.2, forehead rolled back to the roof
//   windscreens lat 0.444..1.215, y 1.974..2.826; seven ribs lat 0.47..1.08, y 1.50..1.82
//   gangway frame lat +-0.446, y 1.08..3.08, standing 0.13 proud; its door's pane lat +-0.225, y 1.985..2.855,
//   the bridge plate folded up at its foot to y 1.55
//   twin headlamps lat +-0.133, y 3.382 in a housing lat +-0.278, y 3.226..3.553; tail lamps lat +-1.072, y 1.176
//   valance from the foot to y 0.10, an opening lat +-1.06 down to y 0.58

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import { CabNose, inRoundRect, type NoseLayer, type NoseQuery, type NoseSpec, type Pt } from "./cabNose.ts";
import { EndFrame } from "./mdmotCab.ts";
import { DR_CROWN, DR_EAVE, DR_FOOT, DR_HALF, FLUTES } from "./traDr2700Shell.ts";

type P3 = [number, number, number];

/** What stands at an end: a driving cab (yellow, headlamps), the trailer's plain copy of it, the vestibule end. */
export type DrEnd = "cab" | "plain" | "vestibule";
/** How far the end's skin reaches back to the lofted body. */
export const joinOf = (end: DrEnd): number => (end === "vestibule" ? 0.12 : 0.42);
const PROFILE: Pt[] = [[DR_FOOT, 0], [2.99, 0], [3.13, 0.025], [3.2, 0.055], [3.27, 0.1], [3.33, 0.16], [3.385, 0.23], [3.42, 0.31], [DR_CROWN, 0.42]];
/** Where the yellow ends on the cab's sides and its roof. */
const PAINT_D = 0.165, PAINT_ROOF = 0.31;
const PANE = { lat: 0.83, y: 2.4, hw: 0.385, hh: 0.426, r: 0.1 };

const screen = (q: NoseQuery, k: number, g: number): boolean => q.lat * k > 0 && inRoundRect(q.lat * k + q.d, q.y, PANE.lat, PANE.y, PANE.hw + g, PANE.hh + g, PANE.r + g);
export function drNose(e: number, xTip: number, end: DrEnd): NoseSpec {
  const join = joinOf(end), k = join / 0.42, y: readonly [number, number] = [1.94, 2.87];
  const base = end === "cab" ? "yellow" : "steelSkin";
  const layers: NoseLayer[] = end === "vestibule" ? [] : [-1, 1].flatMap((s): NoseLayer[] => [
    { mat: "gasket", name: "windscreen seals", where: { face: true, y }, inside: (q) => screen(q, s, 0.0) },
    { mat: "cabGlass", name: `windscreen ${s < 0 ? 1 : 2}`, where: { face: true, y }, inside: (q) => screen(q, s, -0.026) },
  ]);
  if (end !== "vestibule") for (const [y0, y1] of FLUTES) layers.push({ mat: "fluteShade", name: "stainless sides", where: { side: true, y: [y0, y1] }, inside: (q) => q.d > PAINT_D && q.y > y0 && q.y < y1 });
  if (end === "cab") layers.push({ mat: "steelSkin", name: "stainless sides", where: { side: true, y: [DR_FOOT, DR_EAVE] }, inside: (q) => q.d > PAINT_D && q.y < DR_EAVE });
  layers.push({ mat: "roof", name: "roof edge", where: { y: [DR_EAVE, DR_CROWN] }, inside: (q) => q.y > DR_EAVE + 0.02 && q.d > PAINT_ROOF * k });
  return {
    e, xTip, dJoin: join, dSide: end === "vestibule" ? 0.11 : 0.24, profile: PROFILE.map(([h, d]): Pt => [h, d * k]), half: DR_HALF,
    corner: [[DR_FOOT, end === "vestibule" ? 0.1 : 0.16], [DR_CROWN, end === "vestibule" ? 0.1 : 0.16]],
    rows: [DR_FOOT, 1.09, 1.4, 1.974, 2.826, DR_EAVE, 3.13, 3.2, 3.27, 3.33, 3.385, 3.42, DR_CROWN],
    base, layers, cols: [1, 4, 1, 1], tolerance: 0.012, capTop: "roof", capBottom: "underDark",
  };
}

/** A rounded box outline, counter-clockwise, its corner radii below and above. */
const outline = (hw: number, y0: number, y1: number, rb: number, rt: number, n = 3): Ring => {
  const q: Array<[number, number, number, number]> = [[hw - rb, y0 + rb, -Math.PI / 2, rb], [hw - rt, y1 - rt, 0, rt], [-hw + rt, y1 - rt, Math.PI / 2, rt], [-hw + rb, y0 + rb, Math.PI, rb]];
  return q.flatMap(([x, y, a, r]) => Array.from({ length: n + 1 }, (_, k): [number, number] => [x + r * Math.cos(a + (k / n) * (Math.PI / 2)), y + r * Math.sin(a + (k / n) * (Math.PI / 2))]));
};
const moved = (r: Ring, lat: number, y: number): Ring => r.map(([a, b]): [number, number] => [a + lat, b + y]);
const disc = (n: number, r: number, lat: number, y: number): Ring => ngon(n, r, Math.PI / n, lat, y);

/** A flat convex plate facing out of the end at depth d. */
function flat(f: EndFrame, mat: string, ring: Ring, d: number): void {
  const pts = ring.map(([lat, y]) => f.p(d, y, lat));
  const tris: P3[] = [];
  for (let i = 1; i + 1 < pts.length; i++) tris.push(pts[0]!, pts[i]!, pts[i + 1]!);
  f.m.facets(mat, tris, [f.e, 0, 0]);
}

/** A raised frame between two outlines of as many points: its face at depth d, its walls back to dOut and dIn. */
function frame(f: EndFrame, mat: string, wallMat: string, outer: Ring, inner: Ring, d: number, dOut: number, dIn: number): void {
  const n = outer.length;
  const wall = (a: readonly [number, number], b: readonly [number, number], back: number, sign: number): void => {
    if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 1e-6) return;
    const [A, B, C, D] = [f.p(d, a[1], a[0]), f.p(d, b[1], b[0]), f.p(back, b[1], b[0]), f.p(back, a[1], a[0])];
    f.m.facets(wallMat, [A, B, C, A, C, D], [0, -(b[0] - a[0]) * sign, -f.e * (b[1] - a[1]) * sign]);
  };
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    flat(f, mat, [outer[i]!, outer[j]!, inner[j]!, inner[i]!], d);
    wall(outer[i]!, outer[j]!, dOut, 1);
    wall(inner[i]!, inner[j]!, dIn, -1);
  }
}

/** The open gangway's frame, the door in it and the bridge plate folded up at its foot. */
function gangway(f: EndFrame, end: DrEnd): void {
  const m = f.m, paint = end === "cab" ? "yellow" : "steelSkin";
  m.scope("frame", () => frame(f, "gangway", "gangway", outline(0.446, 1.08, 3.078, 0.09, 0.16), outline(0.37, 1.145, 3.0, 0.05, 0.1), -0.134, -0.09, -0.002));
  m.scope("folds", () => frame(f, "gangwayDark", "gangwayDark", outline(0.462, 1.065, 3.092, 0.1, 0.17), outline(0.43, 1.1, 3.06, 0.08, 0.15), -0.092, 0.004, -0.06));
  m.scope("door", () => {
    flat(f, paint, outline(0.385, 1.13, 3.012, 0.05, 0.1), -0.004);
    m.scope("pane frame", () => flat(f, "gasket", outline(0.25, 1.96, 2.88, 0.1, 0.1), -0.009));
    m.scope("pane", () => flat(f, "cabGlass", outline(0.225, 1.985, 2.855, 0.08, 0.08), -0.014));
    f.rod("bright", [-0.035, 1.86, -0.31], [-0.035, 1.76, -0.29], 0.012, 5);
  });
  m.scope("bridge plate", () => {
    f.bar("bridgePlate", -0.05, -0.02, [[-0.34, 1.15], [0.34, 1.15], [0.34, 1.2], [0.25, 1.51], [0.2, 1.548], [-0.2, 1.548], [-0.25, 1.51], [-0.34, 1.2]]);
    for (const l of [-0.23, 0, 0.21]) f.box("gangwayDark", -0.075, -0.045, 1.155, 1.25, l - 0.03, l + 0.03);
  });
  for (const k of [-1, 1]) {
    m.scope("latches", () => f.box("gangway", -0.148, -0.05, 2.2, 2.31, k * 0.455 - 0.045, k * 0.455 + 0.045));
    // the springs that hold the bellows up, their rods running down beside the frame
    m.scope("spring", () => {
      f.rod("lampRim", [-0.07, 2.86, k * 0.492], [-0.07, 3.1, k * 0.492], 0.034, 7);
      f.rod("gangwayDark", [-0.07, 2.35, k * 0.483], [-0.07, 2.87, k * 0.49], 0.01, 4);
      f.box("gangwayDark", -0.085, 0.01, 3.1, 3.135, k * 0.492 - 0.02, k * 0.492 + 0.02);
    });
  }
}

/** The ribs, lamps, labels, rails, wiper and sockets of a cab end. */
function fittings(f: EndFrame, n: CabNose, end: DrEnd): void {
  const m = f.m, paint = end === "cab" ? "yellow" : "steelSkin", shade = end === "cab" ? "yellowShade" : "fluteShade";
  for (const k of [-1, 1]) {
    m.scope("ribs", () => {
      const [y0, y1, count] = [1.495, 1.825, 7], h = (y1 - y0) / count;
      for (let i = 0; i < count; i++) {
        const y = y0 + i * h, [a, b] = [k * 0.475, k * 1.08];
        const row: Array<[number, number, string, number]> = [[y + h * 0.1, 0.002, shade, -1], [y + h * 0.4, -0.018, paint, 0], [y + h * 0.7, -0.018, paint, 1], [y + h * 0.95, 0.002, "", 0]];
        for (let j = 0; j < 3; j++) {
          const [p, q] = [row[j]!, row[j + 1]!];
          const [A, B, C, D] = [f.p(p[1], p[0], a), f.p(p[1], p[0], b), f.p(q[1], q[0], b), f.p(q[1], q[0], a)];
          m.facets(p[2], [A, B, C, A, C, D], [f.e, p[3], 0]);
        }
        for (const [l, n] of [[a, -k], [b, k]] as const) { const q = row.map((r) => f.p(r[1], r[0], l)); m.facets(paint, [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], [0, 0, -f.e * n]); }
      }
      // the signal bracket over the outer ribs
      f.box(paint, -0.04, -0.01, 1.47, 1.6, k * 0.99 - 0.028, k * 0.99 + 0.028);
      f.box(paint, -0.05, 0.004, 1.44, 1.475, k * 0.99 - 0.06, k * 0.99 + 0.06);
    });
    m.scope("tail lamps", () => {
      const [l, y] = [k * 1.06, 1.176];
      f.bar(paint, -0.055, 0.06, disc(14, 0.15, l, y));
      f.bar(shade, -0.062, -0.05, disc(12, 0.092, l, y));
      f.bar("lampDark", -0.1, -0.058, disc(10, 0.045, l, y), disc(10, 0.075, l, y));
      f.box(paint, -0.11, 0.01, 1.35, 1.372, l - 0.135, l + 0.135);
      f.box(shade, -0.05, 0.004, 1.32, 1.35, l - 0.02, l + 0.02);
    });
    m.scope("rails", () => {
      const rail = (y: number, a: number, b: number): void => {
        f.rod(paint, [-0.055, y, k * a], [-0.055, y, k * b], 0.012, 4);
        for (const l of [a, b]) f.rod(paint, [-0.055, y, k * l], [0.01, y, k * l], 0.01, 3, false);
      };
      rail(2.885, 0.56, 0.7);
      rail(1.8, 0.49, 0.62);
      rail(1.42, 0.49, 0.62);
    });
    if (end === "cab") m.scope("warning labels", () => {
      const l = k * 0.875;
      n.decal("labelYellow", quadTris(l - 0.06, 2.995, l + 0.06, 3.175), 0.004);
      const bolt: Array<[Pt, Pt]> = [[[0.02, 3.13], [-0.025, 3.085]], [[-0.025, 3.085], [0.03, 3.09]], [[0.03, 3.09], [-0.015, 3.035]]];
      for (const [a, b] of bolt) n.decal("labelRed", strip([a[0] + l, a[1]], [b[0] + l, b[1]], 0.014), 0.009);
      n.decal("labelRed", quadTris(l - 0.012, 3.14, l + 0.012, 3.162), 0.009);
    });
    m.scope("rain pipes", () => f.box(paint, 0.035, 0.12, 2.9, 3.075, k * 1.375 - 0.028, k * 1.375 + 0.028));
  }
  m.scope("wiper", () => {
    for (const a of [0.74, 0.77]) f.rod("bright", [-0.03, 1.94, a], [-0.05, 2.42, a + 0.29], 0.008, 4);
    f.rod("gasket", [-0.045, 2.2, 0.97], [-0.045, 2.62, 1.12], 0.01, 3);
    f.bar("lampRim", -0.05, 0.004, disc(6, 0.03, 0.75, 1.935));
  });
  if (end === "cab") m.scope("headlights", () => {
    const y = 3.39;
    f.bar("yellow", -0.075, 0.24, moved(outline(0.278, -0.163, 0.163, 0.075, 0.075), 0, y));
    m.scope("rim", () => frame(f, "yellowShade", "yellow", moved(outline(0.284, -0.169, 0.169, 0.08, 0.08), 0, y), moved(outline(0.255, -0.14, 0.14, 0.06, 0.06), 0, y), -0.09, -0.06, -0.07));
    for (const k of [-1, 1]) {
      f.bar("lampRim", -0.1, -0.07, disc(14, 0.096, k * 0.133, y));
      m.scope("lens", () => f.bar("lampWhite", -0.112, -0.099, disc(14, 0.066, k * 0.133, y), disc(14, 0.083, k * 0.133, y)));
    }
  });
  m.scope("jumper sockets", () => {
    for (const l of [0.61, 0.85]) {
      f.bar("hose", -0.12, 0.01, disc(10, 0.1, l, 0.965));
      f.box("underDark", -0.13, 0.01, 1.06, 1.095, l - 0.05, l + 0.05);
    }
  });
}

const quadTris = (a: number, y0: number, b: number, y1: number): Pt[] => [[a, y0], [b, y0], [b, y1], [a, y0], [b, y1], [a, y1]];
function strip(a: Pt, b: Pt, w: number): Pt[] {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (-(b[1] - a[1]) / l) * (w / 2), ny = ((b[0] - a[0]) / l) * (w / 2);
  const q: Pt[] = [[a[0] - nx, a[1] - ny], [b[0] - nx, b[1] - ny], [b[0] + nx, b[1] + ny], [a[0] + nx, a[1] + ny]];
  return [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!];
}

/** The valance under the cab, the gear in its opening, the brake hoses. */
function valance(f: EndFrame): void {
  const m = f.m;
  m.scope("valance", () => {
    const [d0, d1] = [0.02, 0.05];
    f.bar("plough", d0, d1, [[-1.03, 0.1], [1.03, 0.1], [1.06, 0.13], [1.06, 0.24], [1.06, 0.58], [-1.06, 0.58], [-1.06, 0.24], [-1.06, 0.13]]);
    for (const k of [-1, 1]) {
      const r = (q: Ring): Ring => (k < 0 ? q.map(([a, b]): [number, number] => [-a, b]).reverse() : q);
      f.bar("plough", d0, d1, r([[1.06, 0.24], [1.3, 0.37], [1.3, DR_FOOT - 0.002], [1.09, DR_FOOT - 0.002], [1.06, 0.66]]));
      f.bar("plough", d0, d1, r([[0.98, 0.578], [1.061, 0.578], [1.061, 0.66]]));
      // its cheek swept back along the side, the rear edge raked
      f.gusset("plough", [[0.02, 0.37], [0.12, 0.37], [0.46, DR_FOOT - 0.002], [0.02, DR_FOOT - 0.002]].map(([d, y]): [number, number] => [d!, y!]), k * 1.272, k * 1.3);
    }
  });
  m.scope("equipment", () => {
    f.box("underDark", 0.42, 0.5, 0.4, 0.88, -1.15, 1.15);
    for (const k of [-1, 1]) {
      for (const l of [0.7, 0.95]) f.bar("underGrey", 0.1, 0.43, disc(10, 0.1, k * l, 0.735));
      f.box("underDark", 0.12, 0.44, 0.62, 0.88, k * 0.38 - 0.1, k * 0.38 + 0.1);
    }
    f.box("underDark", 0.045, 0.43, 0.5, 0.545, -1.05, 1.05);
    f.box("underGrey", 0.06, 0.435, 0.6, 0.665, -0.5, 0.42);
  });
  hoses(f, 0.02);
}

/** Brake hoses hanging from their cocks: white, blue and red. */
function hoses(f: EndFrame, d: number): void {
  f.m.scope("brake hoses", () => {
    const hose = (cock: string, l0: number, l1: number, low: number, y0: number): void => {
      f.pipe("hose", [[d, y0, l0], [d - 0.09, y0 - 0.12, l0 + (l1 - l0) * 0.1], [d - 0.12, low + 0.1, l0 + (l1 - l0) * 0.45], [d - 0.11, low, l1]], 0.022, 5);
      f.rod(cock, [d + 0.06, y0 + 0.07, l0 - 0.02], [d, y0 - 0.02, l0], 0.032, 6);
      f.rod(cock, [d - 0.02, y0 + 0.05, l0], [d - 0.05, y0 - 0.03, l0 + Math.sign(l0) * 0.11], 0.009, 3);
      f.box(cock, d - 0.13, d - 0.09, low - 0.025, low + 0.03, l1 - 0.05, l1 + 0.05);
    };
    hose("hoseWhite", -0.75, -0.42, 0.28, 0.76);
    hose("hoseBlue", -0.58, -0.12, 0.26, 0.77);
    hose("hoseRed", 0.47, -0.02, 0.24, 0.76);
    hose("hoseWhite", 0.62, 0.3, 0.2, 0.68);
  });
}

/** An automatic knuckle coupler: its shank, the head with the guard arm, the hooked knuckle, the lift bar. */
export function knuckle(f: EndFrame, reach: number): void {
  const m = f.m, y = 0.86;
  // an outline seen from above, (d ahead of the end, lat)
  const plan = (mat: string, ring: ReadonlyArray<readonly [number, number]>, y0: number, y1: number): void => {
    const r = ring.map(([o, l]): [number, number] => [f.X(-o), -f.e * l]);
    let area = 0;
    r.forEach(([x, z], i) => { const [x2, z2] = r[(i + 1) % r.length]!; area += x * z2 - x2 * z; });
    m.prism(mat, area > 0 ? [...r].reverse() : r, y0, y1);
    m.cap(mat, area > 0 ? [...r].reverse() : r, y0, false);
  };
  m.scope("coupler", () => {
    f.box("underGrey", -reach + 0.27, 0.42, y - 0.085, y + 0.085, -0.075, 0.075);
    f.box("underDark", -0.03, 0.06, y - 0.16, y + 0.16, -0.24, 0.24);
    plan("underGrey", [[reach - 0.29, -0.13], [reach - 0.29, 0.13], [reach - 0.16, 0.19], [reach - 0.13, 0.05], [reach - 0.14, -0.16]], y - 0.15, y + 0.15);
    plan("underGrey", [[reach - 0.17, 0.09], [reach - 0.17, 0.2], [reach - 0.02, 0.24], [reach, 0.2]], y - 0.12, y + 0.12);
    plan("bogieIron", [[reach - 0.15, -0.17], [reach - 0.15, -0.05], [reach - 0.05, -0.02], [reach - 0.01, -0.06], [reach - 0.03, -0.15]], y - 0.17, y + 0.17);
    f.rod("underDark", [-reach + 0.22, y - 0.2, -0.05], [-reach + 0.22, y + 0.23, -0.05], 0.03, 6);
  });
}

/** One whole end of a car whose end face stands at e * tip. `joined`: another car's gangway bellows cover its middle. */
export function drEnd(m: MeshBuilder, e: number, tip: number, end: DrEnd, joined: boolean, reach: number): void {
  const f = new EndFrame(m, e, tip);
  const n = new CabNose(m, drNose(e, tip, end));
  m.scope("skin", () => n.draw());
  if (!joined) m.scope("gangway", () => gangway(f, end));
  if (end !== "vestibule") {
    fittings(f, n, end);
    if (end === "cab") valance(f);
  } else {
    m.scope("corner pipes", () => { for (const k of [-1, 1]) f.rod("bright", [-0.02, 1.2, k * 1.2], [-0.02, 2.5, k * 1.2], 0.014, 5); });
  }
  if (end !== "cab") {
    m.scope("headstock", () => f.box("underDark", 0.03, 0.12, 0.62, DR_FOOT - 0.002, -1.1, 1.1));
    if (!joined) hoses(f, 0.03);
  }
  knuckle(f, reach);
}
