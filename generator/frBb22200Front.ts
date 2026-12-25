// The front of the SNCF BB 22200 (frBb22200.ts), the broken nose drawn by frNezCasse.ts with this engine's
// numbers. All measured through seven cameras fitted together (assets/sncf-bb22200: 22342, 22274, 22232,
// 22369, 22394, 22223, 22230), held to 17.48 m over the buffers, 9.694 m between the bogies' centres and the
// rail; the same solution gives the published 4.311 m at the brake resistor's hood.
//
// The nose leans out from its foot (1.45 m, 8.37 m from the middle) to the crease at 2.13 m, 12 cm further on,
// and back again as steeply to the edge of its top at 2.42 m; from there the shelf runs almost level to the
// windscreens' foot, half a metre behind the crease. The panes lean out over it to the roof's visor.
// The paired round lamps share a bulging housing on each side; no other lamp is on the face.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { boss } from "./cd130Body.ts";
import { rect, surfaceDecal, surfacePanel } from "./czElectricKit.ts";
import { letters, wordWidth, type LetterStyle } from "./letters.ts";
import { faceAt, wallAt } from "./smallDieselKit.ts";
import { block, side } from "./vehicleParts.ts";
import { bentRod } from "./atObb1142Body.ts";
import { cabX, nosePaint, onCab, type NezCasse } from "./frNezCasse.ts";

export const W = 1.47;
/** The nose's foot, its crease, the shelf's back edge, the cab's head under the visor. */
export const FOOT = 1.45, CREASE = 2.13, SHELF = 2.58, HEAD_Y = 3.255;
export const NEZ: NezCasse = {
  wall: W, wallEnd: 7.42,
  nose: [[FOOT, 8.37, W, 0.17], [CREASE, 8.49, W, 0.17], [2.2, 8.475, W, 0.17], [2.3, 8.455, 1.435, 0.17], [2.42, 8.43, 1.35, 0.16], [2.47, 8.35, 1.3, 0.15]],
  noseRake: 0.075,
  cab: [[FOOT, 7.61], [SHELF, 7.835], [HEAD_Y, 7.972]],
  cabRake: 0.1, cabEdge: 1.24, shelf: SHELF,
  cabCorner: [[0, 0], [0.4, 0.2], [0.75, 0.55], [1, 1]],
};
/** Where the nose is let into the cab's side. */
export const SEAM = 7.72;
/** The panes: from the pillar to the corner, their foot and head. */
export const SCREEN = { z: [0.155, 1.225], y: [2.625, 3.24] } as const;
/** The lamps' centres [z, y] and rims' radii, and the plane their glasses lie in. */
interface Lamp { z: number; y: number; r: number }
export const HEAD: Lamp = { z: 0.824, y: 1.68, r: 0.152 }, TAIL: Lamp = { z: 0.555, y: 1.645, r: 0.108 }, LAMP_X = 8.45;
/** The plate over the lamps and the number box between them: half widths, feet and heads. */
export const PLATE = { z: 0.415, y: [1.86, 2.11] } as const, BOX = { z: 0.31, y: [1.51, 1.665] } as const;

export type FrontScheme = "beton" | "enVoyage" | "fret";
export interface FrontPaint {
  scheme: FrontScheme;
  /** The lamps' housings, the brackets and the number box; the pillar with its sockets. */
  face: string;
  rail: string;
  ledge: string;
  number: string;
}

/** Convex rings turned over for the end seen from its other side: the reader's u to the right. */
export const reader = (e: number, q: Ring): Ring => (e > 0 ? q.map(([u, v]): [number, number] => [-u, v]).reverse() : q);
/** Words centred on the reader's u at an end, as triangles (z, y). */
export function wordAt(e: number, text: string, u: number, y: number, h: number, style: LetterStyle): Ring[] {
  const w = wordWidth(text, h, style), t = letters(text, e > 0 ? -(u - w / 2) : u - w / 2, y, h, e > 0, style), out: Ring[] = [];
  for (let i = 0; i + 2 < t.length; i += 3) out.push([t[i]!, t[i + 1]!, t[i + 2]!]);
  return out;
}
/** The 2005 SNCF badge, its lower left corner at (u, v), w wide: the field with its bent head, the letters. */
export function badge(u: number, v: number, w: number): Ring {
  return [[u, v], [u + w * 0.94, v], [u + w, v + w * 0.38], [u + w * 0.78, v + w * 0.51], [u + w * 0.5, v + w * 0.59], [u + w * 0.22, v + w * 0.62], [u, v + w * 0.62]];
}
export const BADGE_INK: LetterStyle = { weight: 0.17, slant: 0.14, gap: 0.08, width: 0.6 };

/** The beton's band dropping under the plate, below the band's own foot (z, y). */
const DIP: Ring = [[-0.42, 1.815], [0.42, 1.815], [1.05, 1.99], [-1.05, 1.99]];

/** The convex outline round two circles, anticlockwise, about the end's lamps on side s. */
function pod(s: number, grow: number): Ring {
  const [a, b] = [{ u: HEAD.z, v: HEAD.y, r: HEAD.r + grow }, { u: TAIL.z, v: TAIL.y, r: TAIL.r + grow }];
  const d = Math.hypot(a.u - b.u, a.v - b.v), base = Math.atan2(a.v - b.v, a.u - b.u), open = Math.acos((b.r - a.r) / d);
  const out: Ring = [];
  for (let i = 0; i <= 7; i++) { const t = base - open + (2 * open * i) / 7; out.push([a.u + a.r * Math.cos(t), a.v + a.r * Math.sin(t)]); }
  for (let i = 0; i <= 5; i++) { const t = base + open + ((2 * Math.PI - 2 * open) * i) / 5; out.push([b.u + b.r * Math.cos(t), b.v + b.r * Math.sin(t)]); }
  return s > 0 ? out : out.map(([u, v]): [number, number] => [-u, v]).reverse();
}

function lamps(m: MeshBuilder, e: number, p: FrontPaint): void {
  const n: Vec3 = [e, 0, 0];
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right pair" : "left pair", () => {
      m.scope("housing", () => m.sweep(p.face, "x", pod(s, 0.06), e * 8.2, pod(s, 0.028), e * (LAMP_X - 0.03)));
      for (const l of [HEAD, TAIL])
        m.scope(l.r > 0.12 ? "headlight" : "tail lamp", () => {
          const big = l.r > 0.12, lens = big ? "lampHead" : "lampRed", N = big ? 14 : 12, turn = Math.PI / N, at = faceAt(e, LAMP_X), z = s * l.z;
          m.scope("rim", () => boss(m, "chrome", "x", ngon(N, l.r, turn, z, l.y), e * (LAMP_X - 0.035), e * LAMP_X));
          surfaceDecal(m, "lampRim", at, n, [ngon(N, l.r * 0.82, turn, z, l.y)], 0.003);
          surfaceDecal(m, lens, at, n, [ngon(N, l.r * (big ? 0.75 : 0.72), turn, z, l.y)], 0.006);
          if (big) surfaceDecal(m, "reflector", at, n, [ngon(8, l.r * 0.36, 0, z, l.y)], 0.01);
        });
    });
}

function screens(m: MeshBuilder, e: number, p: FrontPaint): void {
  const at = onCab(NEZ, e), n: Vec3 = [e, 0, 0], { z: [z0, z1], y: [y0, y1] } = SCREEN;
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right pane" : "left pane", () => {
      const ring = (k: number): Ring => { const [a, b] = side(s, z0 + k, z1 - k); return rect(a, y0 + k, b, y1 - k); };
      m.scope("frame", () => surfacePanel(m, "rubber", at, n, ring(0), -0.005, 0.022));
      m.scope("glass", () => surfacePanel(m, "glass", at, n, ring(0.045), 0.01, 0.028));
      m.scope("wiper", () => {
        // hung from a plate on the visor over the pane's middle, parked across it toward the corner
        const z = s * 0.66, u = s * 0.98;
        m.rod("wiper", at(z, 3.3, 0.1), at(u, 2.98, 0.05), 0.012, 4);
        m.rod("rubber", at(s * 0.84, 3.16, 0.045), at(s * 1.09, 2.76, 0.045), 0.011, 4);
        block(m, "steel", ...side(e, cabX(NEZ, HEAD_Y, 0.66) - 0.04, cabX(NEZ, HEAD_Y, 0.66) + 0.075), 3.28, 3.37, z - 0.075, z + 0.075);
      });
      block(m, "socket", ...side(e, cabX(NEZ, 3.05, 0) - 0.05, cabX(NEZ, 3.05, 0) + 0.05), 2.99, 3.12, ...side(s, 0.02, 0.135));
    });
  m.scope("handrail", () => {
    // across the panes' foot, turned down on to the shelf at its ends
    const y = 2.62, x = (z: number): number => cabX(NEZ, y, z) + 0.07;
    bentRod(m, p.rail, [[e * (x(1.2) + 0.03), 2.5, -1.27], [e * x(1.2), y, -1.2], [e * x(0), y, 0], [e * x(1.2), y, 1.2], [e * (x(1.2) + 0.03), 2.5, 1.27]], 0.016, 4);
    for (const z of [-0.8, -0.3, 0.3, 0.8]) m.rod(p.rail, [e * x(Math.abs(z)), y, z], [e * (x(Math.abs(z)) + 0.02), 2.51, z], 0.012, 4, false);
  });
}

function plates(m: MeshBuilder, e: number, p: FrontPaint): void {
  const n: Vec3 = [e, 0, 0], { z, y } = PLATE;
  const x = 8.5, at = faceAt(e, x);
  const backed = (mat: string, w: number, y0: number, y1: number, back: number, front: number): void => block(m, mat, ...side(e, back, front), y0, y1, -w, w);
  m.scope("plate", () => {
    // flat across the wedge, standing off its foot
    backed(p.scheme === "beton" ? "plateEdge" : p.scheme === "enVoyage" ? "plateField" : p.face, z, y[0], y[1], 8.36, x);
    if (p.scheme === "beton") {
      surfaceDecal(m, "plateField", at, n, [rect(-z + 0.022, y[0] + 0.022, z - 0.022, y[1] - 0.022)], 0.004);
      surfaceDecal(m, "plateInk", at, n, wordAt(e, "SNCF", 0, y[0] + 0.05, 0.15, { weight: 0.2, slant: 0.2, width: 1.05, gap: 0.12 }), 0.008);
    } else if (p.scheme === "enVoyage") surfaceDecal(m, "plateInk", at, n, wordAt(e, p.number, 0, y[0] + 0.05, 0.15, { weight: 0.14, width: 0.86, gap: 0.16 }), 0.005);
    else {
      // Fret: the white flash over the letters and the line under them
      surfaceDecal(m, "white", at, n, [reader(e, [[-0.3, 2.03], [0.36, 2.03], [0.36, 2.09]]), reader(e, [[-0.36, 1.885], [0.3, 1.885], [0.3, 1.905], [-0.36, 1.905]])], 0.005);
      surfaceDecal(m, "white", at, n, wordAt(e, "SNCF", 0.02, 1.925, 0.085, { weight: 0.24, slant: 0.2, width: 1.0, gap: 0.12 }), 0.005);
    }
    for (const s of [-1, 1]) block(m, p.face, ...side(e, 8.4, 8.5), 2.065, 2.095, ...side(s, 0.5, 0.56));
  });
  m.scope("number box", () => {
    const f = 8.45;
    backed(p.face, BOX.z, BOX.y[0], BOX.y[1], 8.3, f);
    if (p.scheme === "beton") surfaceDecal(m, "boxField", faceAt(e, f), n, [rect(-BOX.z + 0.02, BOX.y[0] + 0.015, BOX.z - 0.02, BOX.y[1] - 0.015)], 0.003);
    if (p.scheme !== "enVoyage") surfaceDecal(m, p.scheme === "beton" ? "plateInk" : "white", faceAt(e, f), n, wordAt(e, p.number, 0, BOX.y[0] + 0.022, p.scheme === "beton" ? 0.1 : 0.115, { weight: 0.17, width: 0.8, gap: 0.2 }), 0.007);
    block(m, p.face, ...side(e, 8.38, 8.47), 1.7, 1.735, -0.03, 0.03);
  });
  if (p.scheme === "beton") m.scope("band's dip", () => nosePaint(m, "orange", NEZ, e, [DIP], 0.003));
  if (p.scheme === "beton") m.scope("badge", () => {
    nosePaint(m, "logo", NEZ, e, [reader(e, badge(0.5, 1.88, 0.43))], 0.0065);
    nosePaint(m, "logoInk", NEZ, e, wordAt(e, "SNCF", 0.7, 1.945, 0.115, BADGE_INK), 0.01);
  });
  m.scope("lamp brackets", () => {
    // a holder for a tail board outboard of each pair, in the face's paint
    for (const s of [-1, 1]) {
      block(m, p.face, ...side(e, 8.18, 8.4), 1.53, 1.73, ...side(s, 1.17, 1.24));
      block(m, p.face, ...side(e, 8.36, 8.44), 1.58, 1.68, ...side(s, 1.085, 1.18));
    }
  });
}

/** What stands on the nose and the cab front at end e. */
export function bb22200Front(m: MeshBuilder, e: number, p: FrontPaint): void {
  m.scope("windscreen", () => screens(m, e, p));
  m.scope("lamps", () => lamps(m, e, p));
  plates(m, e, p);
  m.scope("ledges", () => {
    // the three chequered steps along the nose's foot, on brackets
    const plan = (q: ReadonlyArray<readonly [number, number]>): Ring => { const r = q.map(([x, z]): [number, number] => [e * x, z]); return e > 0 ? [...r].reverse() : r; };
    const step = (q: Ring): void => { m.prism(p.ledge, q, FOOT - 0.035, FOOT - 0.006); m.cap(p.ledge, q, FOOT - 0.035, false); };
    step(plan([[8.1, -0.32], [8.55, -0.32], [8.58, -0.24], [8.58, 0.24], [8.55, 0.32], [8.1, 0.32]]));
    for (const s of [-1, 1]) {
      const q: Array<[number, number]> = [[8.08, 0.66], [8.5, 0.66], [8.53, 0.74], [8.5, 1.14], [8.4, 1.38], [8.24, 1.5], [8.08, 1.5]];
      step(plan(s < 0 ? q.map(([x, z]): [number, number] => [x, -z]).reverse() : q));
      for (const z of [0.86, 1.24]) m.scope("bracket", () => m.sweep(p.scheme === "beton" ? "orange" : p.ledge, "z", [[e * 8.16, 1.34], [e * 8.4, 1.416], [e * 8.16, 1.416]], s * z - 0.012, [[e * 8.16, 1.34], [e * 8.4, 1.416], [e * 8.16, 1.416]], s * z + 0.012));
    }
  });
  m.scope("seam", () => {
    for (const s of [-1, 1]) {
      const h = 0.009, z = (y: number): number => { for (let i = 1; i < NEZ.nose.length; i++) { const [a, b] = [NEZ.nose[i - 1]!, NEZ.nose[i]!]; if (y <= b[0]) return a[2] + ((b[2] - a[2]) * (y - a[0])) / (b[0] - a[0]); } return 1.3 - (0.06 * (y - 2.47)) / 0.11; };
      const rows = [FOOT, 2.2, 2.3, 2.42, 2.47, 2.555], pts: Vec3[] = [];
      for (let i = 1; i < rows.length; i++) {
        const v = (x: number, y: number): Vec3 => [e * x, y + (y > 2.45 ? 0.004 : 0), s * (z(y) + 0.004)], [a, b] = [rows[i - 1]!, rows[i]!];
        pts.push(v(SEAM - h, a), v(SEAM + h, a), v(SEAM + h, b), v(SEAM - h, a), v(SEAM + h, b), v(SEAM - h, b));
      }
      m.facets("groove", pts, [0, 0.3, s]);
      const [u0, u1] = side(e, SEAM + h, 8.09);
      surfaceDecal(m, "groove", wallAt(s, W), [0, 0, s], [rect(u0, FOOT, u1, FOOT + 0.014)], 0.004);
    }
  });
}
