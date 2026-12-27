// The cab of the CP 2240 (cp2240.ts): an upright moulded front with broad corner columns running back
// over the cab's shoulders, a wide windscreen sunk in a bevelled frame, the destination display in a
// dark cap rolling over the brow, the lamp panel under its smile-shaped line, and the stainless steel
// bumper with the automatic coupler in its gap. See docs/models/cp-2240.md.
//
// Measured on (assets/cp-2240/): photo-cp-2277-lavradio-01-20 head on (364 px/m of the enlarged crop
// across the 3.04 m body), checked against photo-cp-2278 (313 px/m); the corner columns' depth on
// photo-portuguese-railways-2243 by the projective fit of its doors (cp2240Car.ts).

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { NOSE_HOLE, type CabNose } from "./cabNose.ts";
import type { Pt } from "./sliceLoft.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block } from "./vehicleParts.ts";

/** The units drawn: 2278 in yellow with the black chevrons (photo-cp-2278), 2257 in the red and blue of 2004 (photo-train-type-2240). */
export const CP2240_NUMBERS = { regional: "2278", original: "2257" } as const;
/** Where the face meets the body's square end, behind the tip: the corner column's rear edge. */
export const CP2240_JOIN = 1.2;
/** The coupler's head ahead of the tip. */
export const CP2240_REACH = 0.3;
export const CP2240_CROWN = 3.85;
export const CP2240_SHOULDER = 3.2;
/** The body's bottom, the bumper's head (the moulding's foot). */
export const CP2240_FOOT = 0.76;
export const CP2240_SEAM = 1.34;

/** The windscreen's opening in the moulding and the glass sunk in it: half width, foot, head; how deep the glass lies. */
export const CP2240_OPENING = { hw: 1.25, y: [2.05, 3.07] } as const;
export const CP2240_GLASS = { hw: 1.16, y: [2.09, 2.98] } as const;
const SUNK = 0.1;
/** The dark cap: half width, foot; the display in it. */
const CAP = { hw: 0.81, y: 3.115 } as const;
const DISPLAY = { hw: 0.75, y: [3.15, 3.46] } as const;
/** The seams between the front's panel and its corner columns. */
const COLUMN = 1.265;
/** The gap in the bumper the coupler stands in. */
const GAP = 0.42;

const PROFILE: Pt[] = [[CP2240_FOOT, 0.14], [0.84, 0.05], [0.95, 0], [1.28, 0], [CP2240_SEAM, 0.03], [2.05, 0.05], [3.07, 0.14], [3.3, 0.19], [3.46, 0.27], [3.58, 0.38], [3.68, 0.54], [3.76, 0.74], [3.82, 0.98], [CP2240_CROWN, CP2240_JOIN]];

/** The line over the lamp panel, from the column's seam down to the flat middle: [lat, y]. */
const SMILE: Pt[] = [[COLUMN, 1.98], [1.0, 1.825], [0.81, 1.72], [0.66, 1.68], [0.38, 1.67], [0.12, 1.67]];
const smile: Pt[] = [...SMILE.map(([l, y]): Pt => [-l, y]), ...[...SMILE].reverse()];
/** The panel under that line: the lamps and the coupler's cover between them. */
const LAMP_PANEL: Pt[] = [[-COLUMN, CP2240_SEAM], [COLUMN, CP2240_SEAM], ...[...smile].reverse()];
const rect = (l0: number, l1: number, y0: number, y1: number): Pt[] => [[l0, y0], [l1, y0], [l1, y1], [l0, y1]];
const fan = (pts: readonly Pt[]): Pt[] => pts.slice(1, -1).flatMap((p, i) => [pts[0]!, p, pts[i + 2]!]);

/** A polygon kept on the left of the line a -> b. */
function keepLeft(poly: readonly Pt[], a: Pt, b: Pt): Pt[] {
  const side = (p: Pt) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
  const out: Pt[] = [];
  poly.forEach((p, i) => {
    const q = poly[(i + 1) % poly.length]!, [s, t] = [side(p), side(q)];
    if (s >= 0) out.push(p);
    if (s * t < 0) { const k = s / (s - t); out.push([p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]); }
  });
  return out;
}

/** The black chevrons of 2278 between the windscreen and the lamp panel: slanted bars cut off by the smile line. */
export function cp2240Chevrons(): Pt[][] {
  const [top, foot, lean] = [2.02, 1.66, 0.34];
  return [-1.265, -0.695, -0.115, 0.465, 1.035].map((l) => {
    let p: Pt[] = [[l + lean, foot], [l + 0.29 + lean, foot], [l + 0.29, top], [l, top]];
    for (let i = 0; i + 1 < smile.length; i++) p = keepLeft(p, [smile[i]![0], smile[i]![1] + 0.012], [smile[i + 1]![0], smile[i + 1]![1] + 0.012]);
    p = keepLeft(p, [COLUMN - 0.01, 0], [COLUMN - 0.01, 9]);
    return keepLeft(p, [0.01 - COLUMN, 9], [0.01 - COLUMN, 0]);
  }).filter((p) => p.length > 2);
}

/** CP's emblem about (0, 0), the letters h tall (2.44 h wide): one ribbon, the C running up into the P with its tail, as quads. */
export function cp2240Emblem(h: number): Pt[][] {
  const [r, t] = [0.36, 0.13], line: Pt[] = [[-0.18, r]];
  const arc = (cu: number, a0: number, a1: number) => { for (let i = 0; i <= 6; i++) { const a = ((a0 + ((a1 - a0) * i) / 6) * Math.PI) / 180; line.push([cu + r * Math.cos(a), r * Math.sin(a)]); } };
  arc(-0.72, 90, 270);
  line.push([-0.42, -r], [0.08, r]);
  arc(0.72, 90, -90);
  line.push([0.42, -r], [0.2, -0.7]);
  const unit = (a: Pt, b: Pt): Pt => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  // each point's mitred offset
  const off = line.map((p, i): Pt => {
    const a = i > 0 ? unit(line[i - 1]!, p) : unit(p, line[1]!), b = i + 1 < line.length ? unit(p, line[i + 1]!) : a;
    const n: Pt = [-(a[1] + b[1]), a[0] + b[0]], l = Math.hypot(n[0], n[1]), k = t / l / Math.max(0.5, (n[0] * -a[1] + n[1] * a[0]) / l);
    return [n[0] * k, n[1] * k];
  });
  const q = (i: number, s: number): Pt => [h * (line[i]![0] + s * off[i]![0]), h * (line[i]![1] + s * off[i]![1])];
  return line.slice(1).map((_, i) => [q(i, 1), q(i + 1, 1), q(i + 1, -1), q(i, -1)]);
}

const put = (pts: readonly Pt[], lat: number, y: number): Pt[] => pts.map(([a, b]): Pt => [a + lat, b + y]);
const text = (s: string, lat: number, y: number, h: number, stroke = 0.17): Pt[] => strokeText(s, lat - strokeWidth(s, h * 0.6, h * 0.2) / 2, y, h, h * 0.6, h * 0.2, false, h * stroke);

/** The windscreen: the bevel from the opening's edge in to the sunk glass, three panes in one dark field, the wipers hanging from its head. */
function windscreen(m: MeshBuilder, n: CabNose): void {
  const { hw: ow, y: [o0, o1] } = CP2240_OPENING, { hw, y: [g0, g1] } = CP2240_GLASS;
  const skin = (lat: number, y: number, back: number): Vec3 => { const p = n.at(n.uAt(lat, y), y).p; return [p[0] - n.s.e * back, p[1], p[2]]; };
  const cols = [-1, -0.5, 0, 0.5, 1];
  const outer = (k: number, y: number) => skin(k * ow, y, 0), inner = (k: number, y: number) => skin(k * hw, y, SUNK);
  const quad = (mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, out: Vec3) => m.facets(mat, [a, b, c, a, c, d], out);
  const e = n.s.e;
  m.scope("bevel", () => {
    for (let i = 0; i + 1 < cols.length; i++) {
      const [a, b] = [cols[i]!, cols[i + 1]!];
      quad("shell", outer(a, o0), outer(b, o0), inner(b, g0), inner(a, g0), [e, 0.6, 0]);
      quad("shellD", outer(a, o1), outer(b, o1), inner(b, g1), inner(a, g1), [e, -0.6, 0]);
    }
    for (const s of [1, -1]) quad("shellD", outer(s, o0), outer(s, o1), inner(s, g1), inner(s, g0), [e * 0.6, 0, s * e]);
  });
  // a point of the glass's plane, `proud` ahead of it
  const at = (lat: number, y: number, proud: number) => skin(lat, y, SUNK - proud);
  const area = (mat: string, l0: number, l1: number, y0: number, y1: number, proud: number) => {
    const cuts = [l0, ...[-hw / 2, 0, hw / 2].filter((l) => l > l0 + 0.01 && l < l1 - 0.01), l1];
    for (let i = 0; i + 1 < cuts.length; i++) quad(mat, at(cuts[i]!, y0, proud), at(cuts[i + 1]!, y0, proud), at(cuts[i + 1]!, y1, proud), at(cuts[i]!, y1, proud), [e, 0, 0]);
  };
  m.scope("dark field", () => area("screenRim", -hw, hw, g0, g1, 0));
  m.scope("panes", () => { for (const [a, b] of [[-1.12, -0.4], [-0.36, 0.4], [0.44, 1.12]] as const) area("cabGlass", a, b, g0 + 0.035, g1 - 0.035, 0.008); });
  m.scope("wipers", () => {
    // parked upright from the head, both arms leaning to the middle of the front
    for (const [l0, l1] of [[-0.7, -0.44], [0.73, 0.5]] as const) for (const w of [0, 0.05]) m.rod("wiper", at(l0 + w, g1 - 0.02, 0.025), at(l1 + w * 0.6, 2.62, 0.025), 0.009, 4);
  });
}

/** The coupler in the bumper's gap: the dark pocket, the Scharfenberg head with its cone and funnel, the electric boxes, the hoses. */
function coupler(m: MeshBuilder, n: CabNose): void {
  const e = n.s.e, X = (d: number) => e * (n.s.xTip - d);
  const box = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number) => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, z0, z1);
  m.scope("pocket", () => {
    box("recess", 0.6, 0.64, 0.775, 1.33, -GAP - 0.03, GAP + 0.03);
    for (const s of [1, -1]) box("recess", 0.02, 0.6, 0.79, 1.32, s > 0 ? GAP : -GAP - 0.03, s > 0 ? GAP + 0.03 : -GAP);
    box("boxG", -0.02, 0.6, 1.245, 1.325, -GAP, GAP);
  });
  m.scope("head", () => {
    box("couplerG", -0.16, 0.02, 0.86, 1.18, -0.24, 0.24);
    box("knuckle", 0.02, 0.6, 0.94, 1.1, -0.1, 0.1);
    // the cone on the viewer's left, the funnel's mouth on the right
    m.sweep("knuckle", "x", ngon(10, 0.1, 0, e * 0.115, 1.02), Math.min(X(-0.15), X(-CP2240_REACH)), ngon(10, 0.1, 0, e * 0.115, 1.02), Math.max(X(-0.15), X(-CP2240_REACH)));
    m.rod("recess", [X(-0.155), 1.02, -e * 0.115], [X(-0.166), 1.02, -e * 0.115], 0.1, 10);
  });
  m.scope("electric boxes", () => {
    for (const s of [1, -1]) {
      box("boxG", -0.1, 0.3, 0.9, 1.2, s > 0 ? 0.27 : -0.4, s > 0 ? 0.4 : -0.27);
      box("label", -0.105, -0.095, 1.0, 1.1, s * 0.335 - 0.04, s * 0.335 + 0.04);
    }
  });
  m.scope("hoses", () => {
    for (const [z0, z1, y] of [[-0.3, -0.14, 0.52], [0.3, 0.12, 0.47]] as const) {
      m.rod("hose", [X(0.05), 0.9, z0], [X(0.0), y, z0 * 0.95], 0.022, 6);
      m.rod("hose", [X(0.0), y, z0 * 0.95], [X(0.02), y - 0.02, z1], 0.022, 6);
      m.rod("hose", [X(0.02), y - 0.02, z1], [X(0.1), 0.88, z1 * 0.7], 0.022, 6);
    }
  });
}

/** The front's seams, its lamps, the display's text, the emblem and number, the windscreen and the coupler. */
function fittings(m: MeshBuilder, n: CabNose): void {
  const original = m.materials()["blue"] !== undefined;
  m.scope("windscreen", () => windscreen(m, n));
  m.scope("seams", () => {
    const line = (pts: readonly Pt[], w: number) => { for (let i = 0; i + 1 < pts.length; i++) { const [p, q] = [pts[i]!, pts[i + 1]!], l = Math.hypot(q[0] - p[0], q[1] - p[1]), a = (-(q[1] - p[1]) / l) * w, b = ((q[0] - p[0]) / l) * w; n.decal("seam", fan([[p[0] - a, p[1] - b], [q[0] - a, q[1] - b], [q[0] + a, q[1] + b], [p[0] + a, p[1] + b]]), 0.007); } };
    line(smile, 0.007);
    for (const s of [1, -1]) {
      line([[s * COLUMN, 1.36], [s * COLUMN, 2.0], [s * COLUMN, 3.09], [s * COLUMN, 3.3], [s * COLUMN, 3.46], [s * COLUMN, 3.58]], 0.006);
      line([[s * 0.38, 1.36], [s * 0.38, 1.66]], 0.006);
      line(s > 0 ? [[CAP.hw + 0.01, 3.1], [COLUMN - 0.01, 3.1]] : [[0.01 - COLUMN, 3.1], [-CAP.hw - 0.01, 3.1]], 0.006);
    }
  });
  m.scope("lamps", () => {
    for (const s of [1, -1]) {
      for (const [lat, y, r, lens] of [[1.03, 1.65, 0.085, "lampHead"], [0.82, 1.575, 0.068, "amber"], [0.61, 1.525, 0.068, "lampRed"]] as const) n.lamp(s * lat, y, r, lens, "lampRim", 12, -0.024);
      for (const [lat, y] of [[1.17, 1.84], [0.46, 1.6]] as const) n.plate("seam", s * lat, y, ngon(6, 0.016, 0, 0, 0), 0.005, 0.01);
    }
  });
  m.scope("display text", () => n.decal("led", text(original ? "SETUBAL" : "REGIONAL", 0, 3.24, 0.12), 0.012));
  m.scope("markings", () => {
    n.decal("faceInk", text(original ? CP2240_NUMBERS.original : CP2240_NUMBERS.regional, 1.035, 3.165, 0.125), 0.005);
    // the emblem: white on the red under the windscreen, black on the yellow shoulder of 2278
    const [h, lat, y] = original ? [0.17, 0, 1.86] : [0.15, -1.035, 3.235];
    for (const q of cp2240Emblem(h)) n.decal("faceInk", fan(put(q, lat, y)), 0.005);
  });
  m.scope("coupler", () => coupler(m, n));
}

const opening = rect(-CP2240_OPENING.hw, CP2240_OPENING.hw, CP2240_OPENING.y[0], CP2240_OPENING.y[1]);

export const CP2240_FACE: SeriesCabFace = {
  // the cab's side window is the front of the first window strip; the cabin starts behind it
  dJoin: CP2240_JOIN, dSide: 0.75, reach: CP2240_REACH, first: 5.0, roofFrom: 9, bulge: 0.05, cols: [5, 5, 1, 1], tolerance: 0.02,
  profile: PROFILE,
  corner: [[CP2240_FOOT, 0.3], [CP2240_SEAM, 0.24], [CP2240_SHOULDER, 0.24], [3.6, 0.3], [CP2240_CROWN, 0.05]],
  cornerDepth: [[CP2240_FOOT, 0.5], [CP2240_SEAM, 0.38], [CP2240_SHOULDER, 0.42], [3.6, 0.4], [CP2240_CROWN, 0.05]],
  rows: [...new Set([...PROFILE.map(([y]) => y), 1.1, CP2240_SHOULDER, 2.5])].sort((a, b) => a - b),
  bands: () => [[0, CP2240_SEAM - 0.03, "bumperS"], [CP2240_SEAM - 0.03, CP2240_SEAM, "seam"], [CP2240_SEAM, 9, "shell"]], wrap: true,
  // the livery's fields (the blue shoulders, the chevrons) lie under these
  fields: [
    { mat: "cap", pts: rect(-CAP.hw, CAP.hw, CAP.y, CP2240_CROWN) },
    { mat: "screenRim", pts: rect(-DISPLAY.hw, DISPLAY.hw, DISPLAY.y[0], DISPLAY.y[1]) },
    { mat: "display", pts: rect(-0.62, 0.62, 3.195, 3.415) },
    { mat: NOSE_HOLE, pts: opening },
    { mat: NOSE_HOLE, pts: rect(-GAP, GAP, CP2240_FOOT - 0.01, CP2240_SEAM - 0.03) },
  ],
  panes: [],
  lodGlass: { hw: 1.18, y: [2.07, 3.02] },
  lodBands: [[0, CP2240_SEAM, "bumperS"], [CP2240_SEAM, 9, "shell"]],
  lod: { profile: [[CP2240_FOOT, 0.1], [CP2240_SEAM, 0], [3.1, 0.14], [3.6, 0.42], [CP2240_CROWN, CP2240_JOIN]], corner: [[CP2240_FOOT, 0.26], [3.6, 0.26], [CP2240_CROWN, 0.05]], rows: [CP2240_FOOT, CP2240_SEAM, 3.1, 3.6, CP2240_CROWN] },
  fittings,
};

/** The red and blue livery's blue over the front: the lamp panel, the shoulders either side of the cap (itself blue). */
export const CP2240_BLUE_FIELDS: ReadonlyArray<{ mat: string; pts: readonly Pt[] }> = [
  { mat: "blue", pts: LAMP_PANEL },
  { mat: "blue", pts: rect(-COLUMN, COLUMN, CAP.y, CP2240_CROWN) },
];
