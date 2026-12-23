// The body of the LEW Hennigsdorf DR 243 / DB 143 / 112 (dr243.ts), measured through the solved cameras of four photographs
// (assets/dr-243/SOURCES.md, "Measured on photographs"): a flat front upright to a crease under the round third headlamp and
// leaning back over it, both windscreens in one rounded frame, big round lamps beside the number, the paint carried on below
// them round an open cut-out over the buffer beam; upright sides with thirteen beads between the cab doors, and slanting
// louvred panels along the roof's edge. Metres, +X forward, +Y up, +Z right, the rail top at y = 0.

import { ngon, type MaterialSpec, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { lerpTable, rect, roundRect, surfaceDecal, surfacePanel, sweepZ, type Place } from "./czElectricKit.ts";
import { side } from "./vehicleParts.ts";
import { CabNose, NOSE_HOLE, inRoundRect, type NoseLayer, type NoseScan, type Pt } from "./cabNose.ts";
import { letters, wordWidth } from "./letters.ts";

/** The front's foremost plane, how far behind it the face meets the straight body, and that place along the car. */
export const TIP = 7.744, JOIN = 0.92, BODY = TIP - JOIN;
/** The body's lower edge, the crease of the front, the foot and head of the roof's slanting edge, the crown. */
export const FOOT = 1.03, CREASE = 2.38, EAVES = 3.57, SLOPE = 3.905, CROWN = 3.94;
/** Half the width by height: upright sides, a slanting edge, a nearly flat roof. */
export const HALF = 1.471;
export const SECTION: Pt[] = [[FOOT, HALF], [EAVES, HALF], [SLOPE, 1.27], [CROWN, 0.72]];
const hwAt = (y: number): number => lerpTable(SECTION, y);

/** The cut-out over the buffer beam: half width and head. */
export const OPENING = { hw: 1.13, y: 1.245 } as const;
/** The band with the lamps and the number. */
export const BAND: Pt = [1.605, 1.96];
/** The windscreens' common frame: half width, foot and head; the post's half width and the frame's breadth. */
export const SCREEN = { hw: 1.165, y: [2.7, 3.535], r: 0.17, post: 0.045, bar: 0.05 } as const;
/** Round lamps: |z| of the white and the red ones, their height and radius; the third headlamp's height and radius. */
export const LAMPS = { white: 1.003, red: 0.63, y: 1.787, r: 0.158, single: 0.13, topY: 2.522, topR: 0.106 } as const;
/** The ribbed panel between the doors, the door, its two rails, the cab window. */
export const RIBS = { x: 4.48, y: [1.785, 3.36], n: 13 } as const;
export const DOOR = { x: [4.56, 5.17], y: [1.7, 3.43], rails: [4.57, 5.21], railY: [1.34, 2.95] } as const;
export const CAB_WINDOW = { x: [6.2, 6.97], y: [2.71, 3.5] } as const;
/** The panels on the roof's slanting edge from end 1 to end 2, x: louvres, and the closed sheets between them. */
export const LOUVRES: ReadonlyArray<Pt> = [[2.75, 5.56], [-0.6, 0.76], [-5.52, -2.64]];
const PANELS = 6.05;

export interface Badge { w: number; h: number; x: number; y: number; edge?: string; frame: string; field: string; ink: string }
export interface Dr243Look {
  /** The body's paint by height, from its lower edge to the crown. */
  bands: ReadonlyArray<readonly [number, number, string]>;
  /** The band's paint on the ends and round to the cab doors, and the thin line it goes on as between them. */
  cabBand?: { mat: string; line: Pt };
  /** The crown's paint, the slanting edge's closed panels and its louvres. */
  roof: string;
  panel: string;
  louvre: string;
  /** The windscreens' frame, the lamps' rims. */
  frame: string;
  rim: string;
  /** The body's paint for what is bolted on over the crease (the rail, the sockets), and the long rails at the doors. */
  trim: string;
  socket: string;
  /** The long loop down the front's corner. */
  loop: string;
  rail: string;
  /** Red lamps of their own inside the white ones (the 243 / 143), or one lamp a side with the red glass in it (the 112). */
  redLamps: boolean;
  /** White on the front: a bar either side of the badge, or the pointed bib under the windscreens. */
  front?: "bar" | "bib";
  frontBadge?: Badge;
  /** Badges on the sides; x counts from the middle toward end 1. `cab`: at both cabs. */
  sideBadge?: Badge;
  /** White letters by the doors (the Reichsbahn's initials). */
  initials?: string;
  /** The number on a black plate, or its strokes' place on the paint. */
  plate: boolean;
  frontNumberY: number;
  sideNumber: { x: number; y: number; h: number };
  ink: string;
  /** The front number's paint. */
  frontInk: string;
  number: string;
}

export const BODY_PALETTE: Record<string, MaterialSpec> = {
  seam: { color: "#33272a", roughness: 0.8 },
  well: { color: "#141516", roughness: 0.9 },
  silver: { color: "#c3c6c4", metallic: 0.25, roughness: 0.4 },
  plate: { color: "#1b1c1e", roughness: 0.5 },
  tread: { color: "#a9aca8", roughness: 0.6 },
  warning: { color: "#e2b41c", roughness: 0.5 },
};

const INK = { width: 0.6, weight: 0.17, gap: 0.17 };

const fan = (poly: readonly Pt[]): Pt[] => {
  const out: Pt[] = [];
  for (let i = 1; i + 1 < poly.length; i++) out.push(poly[0]!, poly[i]!, poly[i + 1]!);
  return out;
};
const triples = (tris: ReadonlyArray<readonly [number, number]>): Pt[][] => {
  const out: Pt[][] = [];
  for (let i = 0; i + 2 < tris.length; i += 3) out.push([[tris[i]![0], tris[i]![1]], [tris[i + 1]![0], tris[i + 1]![1]], [tris[i + 2]![0], tris[i + 2]![1]]]);
  return out;
};

/** The badge's plain "DB", h high about (0, 0): stems, bars and the bowls' rounded corners as convex pieces. */
function dbLetters(h: number): Pt[][] {
  const t = 0.19 * h, out: Pt[][] = [];
  const box = (a: number, b: number, c: number, d: number): void => { out.push([[a, b], [c, b], [c, d], [a, d]]); };
  /** A bowl from the stem at x0 out to x1 between two heights, its corners of radius R. */
  const bowl = (x0: number, x1: number, y0: number, y1: number, R: number, n: number): void => {
    box(x0, y1 - t, x1 - R, y1);
    box(x0, y0, x1 - R, y0 + t);
    if (y1 - y0 > 2 * R + 1e-6) box(x1 - t, y0 + R, x1, y1 - R);
    for (const [cy, k] of [[y1 - R, 1], [y0 + R, -1]] as Pt[]) for (let i = 0; i < n; i++) {
      const at = (j: number, q: number): Pt => { const a = (j * Math.PI) / (2 * n); return [x1 - R + q * Math.sin(a), cy + k * q * Math.cos(a)]; };
      out.push([at(i, R - t), at(i, R), at(i + 1, R), at(i + 1, R - t)]);
    }
  };
  const w = 0.74 * h, gap = 0.13 * h, x = -w - gap / 2, b = gap / 2;
  box(x, -h / 2, x + t, h / 2);
  bowl(x + t, x + w, -h / 2, h / 2, 0.36 * h, 2);
  box(b, -h / 2, b + t, h / 2);
  bowl(b + t, b + w * 0.95, -t / 2, h / 2, 0.27 * h, 2);
  bowl(b + t, b + w, -h / 2, t / 2, 0.27 * h, 2);
  return out;
}

/** The DB badge about (0, 0), u to the reader's right: its convex pieces by paint, each a step higher. */
function badge(w: number, h: number, b: { edge?: string; frame: string; field: string; ink: string }): Array<{ mat: string; step: number; polys: Pt[][] }> {
  const rr = (k: number, r: number): Pt[] => roundRect(-w / 2 + k * h, w / 2 - k * h, -h / 2 + k * h, h / 2 - k * h, r * h, 3) as Pt[];
  const out: Array<{ mat: string; step: number; polys: Pt[][] }> = [];
  if (b.edge) out.push({ mat: b.edge, step: 0, polys: [rr(0, 0.2)] });
  const k = b.edge ? 0.03 : 0;
  out.push({ mat: b.frame, step: 1, polys: [rr(k, 0.18)] });
  if (b.field === b.frame) out.push({ mat: b.ink, step: 2, polys: [rr(0.085, 0.13)] }, { mat: b.field, step: 3, polys: [rr(0.15, 0.09)] });
  else out.push({ mat: b.field, step: 2, polys: [rr(0.115, 0.1)] });
  out.push({ mat: b.ink, step: 4, polys: dbLetters(h * (b.edge ? 0.6 : 0.54)) });
  return out;
}

// --- the ends ------------------------------------------------------------------------

/** The face on the centre line, d behind the tip by height. */
const PROFILE: Pt[] = [[FOOT, 0], [CREASE, 0], [2.7, 0.028], [3.535, 0.112], [EAVES, 0.125], [3.86, 0.56], [SLOPE, 0.7], [CROWN, JOIN]];
const ROWS = [FOOT, BAND[0], BAND[1], CREASE, 2.7, 3.12, 3.535, EAVES, 3.72, 3.86, SLOPE, CROWN];
/** The bib of the 112: its half width, head, shoulders and point. */
export const BIB = { hw: 1.16, head: 2.66, shoulder: 2.24, point: 1.97 } as const;

function noseLayers(l: Dr243Look): NoseLayer[] {
  const out: NoseLayer[] = l.bands.slice(1).map(([y0, top, mat], i): NoseLayer => {
    // the uppermost paint runs past the crown: ending on it left slivers of the base paint without area
    const y1 = top === CROWN ? CROWN + 0.02 : top;
    return { mat, name: `paint ${i + 2}`, where: { y: [y0, y1] }, inside: (q) => q.y >= y0 && q.y <= y1 };
  });
  const b = l.cabBand;
  if (b) out.push({ mat: b.mat, name: "band", where: { y: [BAND[0], BAND[1]] }, inside: (q) => q.y >= BAND[0] && q.y <= BAND[1] });
  if (l.front === "bib") out.push({
    mat: "white", name: "bib", where: { face: true, y: [BIB.point, BIB.head] },
    inside: (q) => Math.abs(q.lat) <= BIB.hw && q.y <= BIB.head && q.y >= BIB.point + ((BIB.shoulder - BIB.point) * Math.abs(q.lat)) / BIB.hw,
  });
  out.push({ mat: NOSE_HOLE, name: "beam cut-out", where: { face: true, y: [FOOT, OPENING.y] }, inside: (q) => q.y <= OPENING.y && Math.abs(q.lat) <= OPENING.hw - Math.max(0, q.y - OPENING.y + 0.05) });
  // one frame round both windscreens, a post between them
  const [y0, y1] = SCREEN.y, cy = (y0 + y1) / 2, hh = (y1 - y0) / 2;
  out.push({ mat: l.frame, name: "windscreen frame", where: { face: true, y: [y0, y1] }, inside: (q) => Math.abs(q.u) <= 2 && inRoundRect(q.lat, q.y, 0, cy, SCREEN.hw, hh, SCREEN.r) });
  return out;
}

function drawFace(m: MeshBuilder, e: number, l: Dr243Look, shared: NoseScan): void {
  const n = new CabNose(m, {
    e, xTip: TIP, dJoin: JOIN, dSide: 0.5, profile: PROFILE, half: SECTION, rows: ROWS,
    corner: [[FOOT, 0.23], [EAVES, 0.24], [SLOPE, 0.2], [CROWN, 0.12]],
    cornerDepth: [[FOOT, 0.2], [EAVES, 0.2], [SLOPE, 0.12], [CROWN, 0]],
    base: l.bands[0]![2], layers: noseLayers(l), cols: [1, 3, 1, 1], tolerance: 0.03, capTop: l.roof, noBottomCap: true, shared,
  });
  m.scope("skin", () => n.draw());
  // the corners' foot either side of the cut-out, closed from below
  m.scope("underside", () => {
    const mid = e * (BODY + 0.16), hw = OPENING.hw;
    m.facets("frame", ([[e * BODY, -hw], [mid, -hw], [mid, hw], [e * BODY, -hw], [mid, hw], [e * BODY, hw]] as Pt[]).map(([x, w]): Vec3 => [x, FOOT, w]), [0, -1, 0]);
    for (const s of [-1, 1]) {
      const pts = [1, 1.25, 1.5, 1.75, 2, 3, 4].map((u): Pt => { const p = n.at(s * u, FOOT).p; return [p[0], p[2]]; });
      const z = -e * s * OPENING.hw, poly: Pt[] = [[e * TIP, z], ...pts, [e * BODY, z]];
      m.facets("frame", fan(poly).map(([x, w]): Vec3 => [x, FOOT, w]), [0, -1, 0]);
    }
  });
  // the cut-out's cheeks and ceiling back to the buffer beam
  m.scope("beam recess", () => {
    const X = e * 7.42, T = e * (TIP - 0.004), h = OPENING.hw, y = OPENING.y, c = 0.05;
    const quad = (a: Vec3, b: Vec3, cc: Vec3, d: Vec3, nn: Vec3): void => m.facets("well", [a, b, cc, a, cc, d], nn);
    for (const s of [-1, 1]) {
      quad([X, FOOT, s * h], [T, FOOT, s * h], [T, y - c, s * h], [X, y - c, s * h], [0, 0, -s]);
      quad([X, y - c, s * h], [T, y - c, s * h], [T, y, s * (h - c)], [X, y, s * (h - c)], [0, -1, -s]);
    }
    quad([X, y, -(h - c)], [T, y, -(h - c)], [T, y, h - c], [X, y, h - c], [0, -1, 0]);
  });
  m.scope("fittings", () => fittings(m, n, e, l));
}

function fittings(m: MeshBuilder, n: CabNose, e: number, l: Dr243Look): void {
  const off = (lat: number, y: number, o: number): Vec3 => { const f = n.frameAt(lat, y); return [f.p[0] + f.n[0] * o, f.p[1] + f.n[1] * o, f.p[2] + f.n[2] * o]; };
  const bar = (mat: string, a: Pt, b: Pt, r: number, o: number, o2 = o, k = 5): void => m.rod(mat, off(a[0], a[1], o), off(b[0], b[1], o2), r, k);
  /** A grab iron: its bar off the skin on two feet. */
  const iron = (mat: string, a: Pt, b: Pt, r = 0.014): void => {
    bar(mat, a, b, r, 0.06, 0.06, 5);
    for (const p of [a, b]) bar(mat, p, p, r, -0.01, 0.06, 4);
  };
  const lay = (mat: string, polys: readonly Pt[][], proud: number): void => { if (polys.length) n.decal(mat, polys.flatMap((p) => fan(p)), proud); };
  const box = (w: number, h: number): Pt[] => rect(-w / 2, -h / 2, w / 2, h / 2) as Pt[];
  // the panes in their frame, each with a dark gasket
  const [y0, y1] = SCREEN.y, g = SCREEN.bar, rr = (s: number, k: number): Pt[] => {
    const [a, b] = [SCREEN.post + k, SCREEN.hw - g - k], R = SCREEN.r - g - k, r = 0.035;
    // the two outer corners wide, the inner ones tight
    const arc = (cu: number, cv: number, q: number, a0: number, N: number): Pt[] => Array.from({ length: N + 1 }, (_, i): Pt => [cu + q * Math.cos(a0 + (i * Math.PI) / (2 * N)), cv + q * Math.sin(a0 + (i * Math.PI) / (2 * N))]);
    const [lo, hi] = [y0 + g + k, y1 - g - k];
    const p = [...arc(b - R, lo + R, R, -Math.PI / 2, 4), ...arc(b - R, hi - R, R, 0, 4), ...arc(a + r, hi - r, r, Math.PI / 2, 1), ...arc(a + r, lo + r, r, Math.PI, 1)];
    return s > 0 ? p : p.map(([u, v]): Pt => [-u, v]).reverse();
  };
  m.scope("gasket", () => { for (const s of [-1, 1]) lay("rubber", [rr(s, 0)], 0.005); });
  for (const s of [-1, 1]) m.scope(s < 0 ? "windscreen left" : "windscreen right", () => lay("glass", [rr(s, 0.016)], 0.009));
  /** A round lamp facing ahead: its rim standing off the front, the glass sunk a little into it. */
  const lamp = (glass: string, z: number, y: number, r: number, x0: number, x1: number, k: number): void => {
    const cone = (mt: string, r0: number, a: number, r1: number, b: number): void => {
      const q0 = ngon(k, r0, 0, z, y), q1 = ngon(k, r1, 0, z, y);
      if (e > 0) m.sweep(mt, "x", q0, a, q1, b, false); else m.sweep(mt, "x", q1, -b, q0, -a, false);
    };
    const disc = (mt: string, q: number, x: number): void => surfaceDecal(m, mt, (u, v, d) => [e * (x + d), v, u], [e, 0, 0], [ngon(k, q, 0, z, y)], 0);
    m.scope("rim", () => { cone(l.rim, r, x0, r * 0.95, x1); disc(l.rim, r * 0.95, x1); });
    m.scope("ring", () => disc("rubber", r * 0.86, x1 + 0.004));
    m.scope("lens", () => { cone(glass, r * 0.76, x1 + 0.004, r * 0.55, x1 + 0.014); disc(glass, r * 0.55, x1 + 0.014); });
    if (glass === "lampHead") m.scope("bulb", () => disc("silver", r * 0.2, x1 + 0.021));
  };
  m.scope("top headlight", () => lamp("lampHead", 0, LAMPS.topY, LAMPS.topR, TIP - 0.08, TIP + 0.045, 12));
  for (const s of [-1, 1])
    m.scope(s < 0 ? "left lamps" : "right lamps", () => {
      const zw = -e * s * LAMPS.white, zr = -e * s * LAMPS.red;
      m.scope("headlight", () => lamp("lampHead", zw, LAMPS.y, l.redLamps ? LAMPS.r : LAMPS.single, TIP - 0.02, TIP + 0.05, 16));
      if (l.redLamps) {
        m.scope("tail light", () => lamp("lampRed", zr, LAMPS.y, LAMPS.r, TIP - 0.02, TIP + 0.05, 16));
        m.scope("lamp bracket", () => n.plate(l.cabBand ? l.cabBand.mat : l.trim, s * 0.815, LAMPS.y - 0.135, box(0.07, 0.06), 0.03, 0.04));
      } else m.scope("tail glass", () => {
        // the red glass in the foot of the one lamp
        const R = LAMPS.single * 0.7, q: Ring = [200, 225, 250, 270, 290, 315, 340].map((a): [number, number] => [zw + R * Math.cos((a * Math.PI) / 180), LAMPS.y + R * Math.sin((a * Math.PI) / 180)]);
        surfaceDecal(m, "lampRed", (u, v, d) => [e * (TIP + 0.068 + d), v, u], [e, 0, 0], [q], 0.004);
      });
    });
  if (l.front === "bar") m.scope("white bar", () => lay("white", [rect(-1.14, 2.015, -0.25, 2.3) as Pt[], rect(0.25, 2.015, 1.14, 2.3) as Pt[]], 0.005));
  const fb = l.frontBadge;
  if (fb) m.scope("badge", () => { for (const p of badge(fb.w, fb.h, fb)) lay(p.mat, p.polys.map((q) => q.map(([u, v]): Pt => [u, v + fb.y])), 0.006 + 0.003 * p.step); });
  m.scope("number", () => {
    const y = l.frontNumberY, h = l.plate ? 0.15 : 0.125, w = wordWidth(l.number, h, INK);
    if (l.plate) {
      m.scope("plate", () => { n.plate("silver", 0, y, box(0.84, 0.212), 0.012, 0.02); n.plate("plate", 0, y, box(0.822, 0.194), 0.017, 0.02); });
      m.scope("digits", () => lay("silver", triples(letters(l.number, -w / 2, y - h / 2, h, false, INK)), 0.022));
    } else lay(l.frontInk, triples(letters(l.number, -w / 2, y - h / 2, h, false, INK)), 0.006);
  });
  // the step under the lamps: a grated tread on two angles, in halves
  m.scope("step", () => {
    const X = (a: number, b: number): Pt => (e > 0 ? [TIP + a, TIP + b] : [-TIP - b, -TIP - a]);
    const [a, b] = X(-0.01, 0.17), [c, d] = X(0.17, 0.182);
    for (const [z0, z1] of [[-1.09, -0.035], [0.035, 1.09]] as Pt[]) {
      m.sweep("under", "x", rect(z0, 1.418, z1, 1.442), a, rect(z0, 1.418, z1, 1.442), b);
      m.sweep("tread", "x", rect(z0 - 0.004, 1.41, z1 + 0.004, 1.45), c, rect(z0 - 0.004, 1.41, z1 + 0.004, 1.45), d);
    }
    for (const z of [-1.07, -0.02, 1.05]) m.sweep(l.bands[0]![2], "x", rect(z, 1.35, z + 0.035, 1.417), a, rect(z, 1.35, z + 0.035, 1.417), b);
  });
  m.scope("rail", () => {
    bar(l.trim, [-0.69, 2.637], [0.69, 2.637], 0.016, 0.07, 0.07, 6);
    for (const lat of [-0.66, 0.66]) bar(l.trim, [lat, 2.637], [lat, 2.637], 0.014, -0.01, 0.07, 4);
  });
  m.scope("grab irons", () => {
    iron(l.socket === "silver" ? "silver" : l.trim, [-1.12, 2.412], [-0.815, 2.412]);
    iron(l.trim, [-1.34, 1.65], [-1.34, 1.93], 0.016);
  });
  m.scope("sockets", () => {
    for (const s of [-1, 1]) {
      n.plate(l.socket, s * 0.4, 2.5, box(0.085, 0.09), 0.07, 0.09);
      n.plate(l.socket, s * 0.4, 2.44, box(0.06, 0.05), 0.055, 0.07);
    }
  });
  // pivoted under each pane's outer third, the blades standing up along the outer edges
  m.scope("wipers", () => {
    for (const s of [-1, 1]) {
      n.plate("black", s * 0.8, 2.655, box(0.05, 0.075), 0.05, 0.07);
      bar("black", [s * 0.81, 2.67], [s * 1.055, 3.1], 0.012, 0.055, 0.04, 4);
      bar("black", [s * 1.03, 2.92], [s * 1.06, 3.36], 0.012, 0.025, 0.025, 4);
      n.plate("black", s * 1.05, 3.11, box(0.045, 0.07), 0.045, 0.03);
    }
  });
  m.scope("warning signs", () => lay("warning", [rect(-1.17, 2.46, -1.12, 2.57) as Pt[]], 0.006));
}

// --- the straight body -----------------------------------------------------------------

const onWall = (s: number): Place => (x, y, d) => [x, y, s * (hwAt(y) + d)];
const span = (e: number, a: number, b: number): Pt => (e > 0 ? [a, b] : [-b, -a]);

function shell(m: MeshBuilder, l: Dr243Look): void {
  const cut = l.cabBand ? [BAND[0], l.cabBand.line[1], BAND[1]] : [];
  const heights = [...new Set([FOOT, EAVES, SLOPE, CROWN, ...l.bands.map((b) => b[1]), ...cut])].sort((a, b) => a - b);
  const bandAt = (y: number): string => (l.bands.find((b) => y >= b[0] && y < b[1]) ?? l.bands[l.bands.length - 1]!)[2];
  const D = 5.19;
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right wall" : "left wall", () => {
      for (let i = 1; i < heights.length; i++) {
        const [a, b] = [heights[i - 1]!, heights[i]!], y = (a + b) / 2, [w0, w1] = [hwAt(a), hwAt(b)];
        const strip = (x0: number, x1: number, mat: string): void => {
          const q: Vec3[] = [[x0, a, s * w0], [x1, a, s * w0], [x1, b, s * w1], [x0, b, s * w1]];
          m.facets(mat, [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], [0, w0 - w1 > 0.02 ? 1 : 0, s]);
        };
        const cab = l.cabBand && y > BAND[0] && y < BAND[1] ? l.cabBand : undefined;
        // the broad band ends at the doors; a thin line along its foot goes on between them
        if (cab) {
          const line = y > cab.line[0] && y < cab.line[1];
          m.scope("band", () => { strip(-BODY, -D, cab.mat); if (line) strip(-D, D, cab.mat); strip(D, BODY, cab.mat); });
          if (!line) strip(-D, D, bandAt(y));
        } else strip(-BODY, BODY, bandAt(y));
      }
    });
  m.scope("crown", () => { const w = SECTION[SECTION.length - 1]![1]; m.cap(l.roof, [[-BODY, -w], [-BODY, w], [BODY, w], [BODY, -w]], CROWN); });
  m.scope("floor", () => m.cap("frame", [[-BODY, -HALF], [-BODY, HALF], [BODY, HALF], [BODY, -HALF]], FOOT, false));
}

/** The slanting panels along the roof's edge: louvres of upright slats, closed sheets between them, a dark strip over all. */
function roofEdge(m: MeshBuilder, l: Dr243Look, s: number): void {
  const at = onWall(s), n: Vec3 = [0, 0.6, s], [y0, y1] = [EAVES + 0.006, SLOPE - 0.008];
  m.scope("sheets", () => {
    const xs = [PANELS, ...LOUVRES.flatMap(([a, b]) => [b, a]), -PANELS], q: Ring[] = [];
    for (let i = 0; i + 1 < xs.length; i += 2) q.push(rect(xs[i + 1]! + 0.012, y0, xs[i]! - 0.012, y1));
    surfaceDecal(m, l.panel, at, n, q, 0.006);
  });
  LOUVRES.forEach(([a, b], i) => m.scope(`louvre ${i + 1}`, () => {
    m.scope("field", () => surfacePanel(m, l.louvre, at, n, rect(a, y0, b, y1), -0.01, 0.022));
    const N = Math.round((b - a) / 0.115), p = (b - a - 0.06) / N, slats: Ring[] = [];
    for (let k = 0; k < N; k++) slats.push(rect(a + 0.03 + k * p + p * 0.3, y0 + 0.03, a + 0.03 + k * p + p * 0.72, y1 - 0.03));
    m.scope("slats", () => surfaceDecal(m, "slat", at, n, slats, 0.026));
  }));
  m.scope("gutter", () => sweepZ(m, "roofDark", rect(-PANELS, SLOPE - 0.012, PANELS, SLOPE + 0.018), side(s, 1.2, 1.292)));
}

/** The machine room's side: the beads, the number, a badge, and the round holes in the lower edge. */
function machineRoom(m: MeshBuilder, l: Dr243Look, s: number): void {
  const at = onWall(s), n: Vec3 = [0, 0, s];
  const bandAt = (y: number): string => (l.bands.find((b) => y >= b[0] && y < b[1]) ?? l.bands[l.bands.length - 1]!)[2];
  const [r0, r1] = RIBS.y, p = (r1 - r0) / (RIBS.n - 1), X = RIBS.x;
  // each bead a three-sided bar: its lit upper face, its front and the shaded face under it
  const byMat = new Map<string, number[]>();
  for (let i = 0; i < RIBS.n; i++) { const y = r0 + i * p, mat = bandAt(y); byMat.set(mat, [...(byMat.get(mat) ?? []), y]); }
  m.scope("ribs", () => {
    for (const [mat, ys] of byMat) {
      const quad = (y: number, a: number, da: number, b: number, db: number): Vec3[] => { const q: Vec3[] = [at(-X, y + a, da), at(X, y + a, da), at(X, y + b, db), at(-X, y + b, db)]; return [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!]; };
      m.facets(mat, ys.flatMap((y) => quad(y, 0.004, 0.028, 0.03, 0)), [0, 0.8, s * 0.6]);
      m.facets(mat, ys.flatMap((y) => quad(y, -0.014, 0.028, 0.004, 0.028)), n);
      m.facets(`${mat}Shade`, ys.flatMap((y) => quad(y, -0.034, 0, -0.014, 0.028)), [0, -0.8, s * 0.6]);
      // and its shadow on the wall
      surfaceDecal(m, `${mat}Shade`, at, n, ys.map((y) => rect(-X, y - 0.05, X, y - 0.034)), 0.003);
    }
  });
  // paint read from outside: u to the reader's right
  const read: Place = (u, y, d) => [s * u, y, s * (hwAt(y) + d)];
  m.scope("number", () => {
    const { x, y, h } = l.sideNumber, w = wordWidth(l.number, h, INK), u = s * x;
    if (l.plate) {
      m.scope("plate", () => surfacePanel(m, "plate", at, n, rect(x - 0.43, y - 0.1, x + 0.43, y + 0.1), -0.01, 0.036));
      surfaceDecal(m, "silver", read, n, triples(letters(l.number, u - w / 2, y - h / 2, h, false, INK)), 0.04);
    } else surfaceDecal(m, l.ink, read, n, triples(letters(l.number, u - w / 2, y - h / 2, h, false, INK)), 0.004);
  });
  const b = l.sideBadge;
  if (b) m.scope("badge", () => { const o = Math.abs(b.x) < X ? 0.03 : 0.004; for (const q of badge(b.w, b.h, b)) surfaceDecal(m, q.mat, read, n, q.polys.map((r) => r.map(([u, v]): Pt => [s * b.x + u, v + b.y])), o + 0.003 * q.step); });
  m.scope("holes", () => {
    surfaceDecal(m, "well", at, n, [ngon(12, 0.072, 0, 1.25, 1.43), ngon(12, 0.072, 0, -1.22, 1.43)], 0.004);
    const oval = (a: number, h: number): Ring => ngon(14, 1, 0, 0, 0).map(([u, v]): [number, number] => [0.73 + u * a, 1.415 + v * h]);
    surfaceDecal(m, "silver", at, n, [oval(0.115, 0.2)], 0.004);
    surfaceDecal(m, "well", at, n, [oval(0.085, 0.165)], 0.008);
  });
  m.scope("lettering", () => {
    const q: Ring[] = [];
    for (let r = 0; r < 6; r++) q.push(rect(-2.2, 1.5 - r * 0.06, -2.2 + (r % 2 ? 0.16 : 0.24), 1.516 - r * 0.06));
    for (let r = 0; r < 3; r++) q.push(rect(2.05, 1.27 - r * 0.05, 2.5 - r * 0.06, 1.286 - r * 0.05));
    surfaceDecal(m, l.ink, read, n, q, 0.004);
  });
}

/** One cab's side: its window, the door between the two long rails, the step holes under it, the initials. */
function cabSide(m: MeshBuilder, l: Dr243Look, s: number, e: number): void {
  const at = onWall(s), n: Vec3 = [0, 0, s];
  const panel = (mat: string, q: Ring, d0: number, d1: number): void => surfacePanel(m, mat, at, n, q, d0, d1);
  const r4 = (a: number, b: number, c: number, d: number): Ring => { const [p, q] = span(e, a, b); return rect(p, c, q, d); };
  const rr = (a: number, b: number, c: number, d: number, r: number, k = 2): Ring => { const [p, q] = span(e, a, b); return roundRect(p, q, c, d, r, k); };
  const read: Place = (u, y, d) => [s * u, y, s * (hwAt(y) + d)];
  m.scope("cab window", () => {
    const [a, b] = CAB_WINDOW.x, [y0, y1] = CAB_WINDOW.y;
    m.scope("gasket", () => panel("rubber", rr(a, b, y0, y1, 0.15), -0.01, 0.012));
    m.scope("frame", () => surfaceDecal(m, "silver", at, n, [rr(a + 0.045, b - 0.045, y0 + 0.045, y1 - 0.045, 0.11)], 0.017));
    m.scope("pane", () => surfaceDecal(m, "glass", at, n, [rr(a + 0.072, b - 0.068, y0 + 0.075, y1 - 0.068, 0.085)], 0.022));
    m.scope("drip rail", () => panel(l.trim, r4(a - 0.06, b + 0.06, y1 + 0.03, y1 + 0.052), -0.01, 0.03));
  });
  m.scope("door", () => {
    // the leaf's joint, rounded at the head
    const [a, b] = DOOR.x, [y0, y1] = DOOR.y, w = 0.013, r = 0.13, line: Ring[] = [];
    for (const x of [a, b]) line.push(r4(x - w / 2, x + w / 2, y0 + 0.05, y1 - r));
    line.push(r4(a + r, b - r, y1 - w, y1), r4(a + 0.05, b - 0.05, y0, y0 + w));
    for (const [x, k] of [[a, 1], [b, -1]] as Pt[]) {
      for (let i = 0; i < 2; i++) {
        const q = (j: number, R: number): Pt => { const t = (j * Math.PI) / 4; return [e * (x + k * (r - R * Math.cos(t))), y1 - r + R * Math.sin(t)]; };
        line.push([q(i, r), q(i, r - w), q(i + 1, r - w), q(i + 1, r)]);
      }
      line.push([[e * x, y0 + 0.05], [e * (x + k * w), y0 + 0.05], [e * (x + k * (0.05 + w)), y0], [e * (x + k * 0.05), y0]]);
    }
    m.scope("joint", () => surfaceDecal(m, "seam", at, n, line, 0.005));
    m.scope("latch", () => panel("silver", r4(5.03, 5.12, 2.02, 2.045), 0, 0.03));
  });
  m.scope("handrails", () => {
    const [y0, y1] = DOOR.railY, z = s * (HALF + 0.062);
    for (const x of DOOR.rails) {
      // the head bent over toward the cab and into the wall, the foot on its bracket
      m.rod(l.rail, [e * x, y0, z], [e * x, y1 - 0.08, z], 0.0165, 6);
      m.rod(l.rail, [e * x, y1 - 0.08, z], [e * (x + 0.035), y1, z], 0.0165, 6, false);
      m.rod(l.rail, [e * (x + 0.035), y1, z], [e * (x + 0.1), y1 + 0.01, s * (HALF - 0.005)], 0.0165, 5, false);
      m.rod(l.rail, [e * x, y0 + 0.02, s * (HALF - 0.01)], [e * x, y0 + 0.02, z], 0.019, 4, false);
      m.rod(l.rail, [e * x, 2.25, s * (HALF - 0.01)], [e * x, 2.25, z], 0.011, 4, false);
    }
  });
  m.scope("steps", () => {
    for (const [y0, y1] of [[1.375, 1.535], [1.105, 1.255]] as Pt[]) {
      panel("silver", rr(4.72, 5.055, y0, y1, 0.055, 2), -0.01, 0.006);
      surfaceDecal(m, "well", at, n, [rr(4.745, 5.03, y0 + 0.022, y1 - 0.022, 0.04, 2)], 0.01);
    }
    surfaceDecal(m, "well", at, n, [ngon(8, 0.03, 0, e * 4.42, 1.21), ngon(8, 0.03, 0, e * 4.2, 1.24), ngon(8, 0.022, 0, e * 4.3, 1.52), ngon(8, 0.022, 0, e * 4.42, 1.52)], 0.004);
  });
  m.scope("holes", () => surfaceDecal(m, "well", at, n, [ngon(12, 0.078, 0, e * 7.04, 1.452)], 0.004));
  const word = l.initials;
  if (word) m.scope("initials", () => { const h = 0.24, st = { width: 0.72, weight: 0.23, gap: 0.12 }, w = wordWidth(word, h, st); surfaceDecal(m, "white", read, n, triples(letters(word, s * e * 5.42 - w / 2, 2.995, h, false, st)), 0.004); });
  m.scope("cab digit", () => surfaceDecal(m, l.ink, read, n, triples(letters(e > 0 ? "1" : "2", s * e * 5.42 - 0.03, l.cabBand ? 2.84 : 1.4, 0.11, false, INK)), 0.004));
  // the framed inspection table by the front corner
  m.scope("inspection table", () => {
    const x = s * e * 6.86, q: Ring[] = [];
    for (const y of [1.1, 1.155, 1.21, 1.262]) q.push(rect(x - 0.38, y, x + 0.38, y + 0.009));
    for (const u of [-0.38, 0.371]) q.push(rect(x + u, 1.11, x + u + 0.009, 1.262));
    for (const [u, y] of [[-0.3, 1.226], [-0.08, 1.226], [0.2, 1.226], [-0.34, 1.172], [-0.08, 1.172], [-0.34, 1.12]] as Pt[]) q.push(rect(x + u, y, x + u + 0.14, y + 0.018));
    surfaceDecal(m, l.ink, read, n, q, 0.004);
  });
}

export function dr243Body(m: MeshBuilder, l: Dr243Look): void {
  const shared: NoseScan = { memo: new Map(), scanCols: new Map() };
  m.scope("shell", () => shell(m, l));
  for (const e of [1, -1]) m.scope(e > 0 ? "front cab" : "rear cab", () => drawFace(m, e, l, shared));
  m.scope("sides", () => {
    for (const s of [1, -1])
      m.scope(s > 0 ? "right side" : "left side", () => {
        m.scope("roof edge", () => roofEdge(m, l, s));
        machineRoom(m, l, s);
        for (const e of [1, -1]) m.scope(e > 0 ? "cab front" : "cab rear", () => cabSide(m, l, s, e));
      });
  });
}
