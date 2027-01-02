// The front of the NS 1600 / 1700 (nl1700.ts): the broken nose, drawn by frNezCasse.ts with this engine's own
// numbers, and what stands on it. Measured through nine cameras fitted together (assets/ns-1700: 1616 side-on,
// 1752, 1723, 1768, 1746, DB 1604, 1770, 1744, 1612; 2 to 3 px left over), held to 17.64 m over the buffers,
// 1.75 m between them and the bogies' 9.694 m.
//
// The nose leans out from its foot (1.44 m, 8.22 m from the middle) to the crease at 2.12 m, 15 cm further on,
// back to the edge of its top at 2.39 m and almost level to the windscreens' foot. The cab front leans out over
// it under the lip of the roof. One round lamp faces straight ahead from a box let into the bevel over the
// crease; on each side a white and a red lamp of one size share a long rounded housing.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { boss } from "./cd130Body.ts";
import { rect, roundRect, surfaceDecal, surfacePanel } from "./czElectricKit.ts";
import { letters, wordWidth, type LetterStyle } from "./letters.ts";
import { faceAt, wallAt } from "./smallDieselKit.ts";
import { block, side } from "./vehicleParts.ts";
import { bentRod } from "./atObb1142Body.ts";
import { cabX, nosePaint, onCab, type NezCasse } from "./frNezCasse.ts";

/** Half the body's width: 5 cm a side under the published 3.047 m, so the rails keep the 3.1 m gauge. */
export const W = 1.47;
/** The nose's foot (and the grey sill's top), its crease, the shelf's back edge, the cab's head under the lip. */
export const FOOT = 1.44, CREASE = 2.12, SHELF = 2.535, HEAD_Y = 3.235;
export const NEZ: NezCasse = {
  wall: W, wallEnd: 7.38,
  nose: [[FOOT, 8.215, W, 0.19], [CREASE, 8.37, W, 0.19], [2.19, 8.35, W, 0.19], [2.28, 8.325, 1.435, 0.18], [2.39, 8.285, 1.35, 0.16], [2.44, 8.2, 1.3, 0.15]],
  noseRake: 0.075,
  cab: [[FOOT, 7.53], [SHELF, 7.755], [HEAD_Y, 7.895]],
  cabRake: 0.1, cabEdge: 1.24, shelf: SHELF,
  cabCorner: [[0, 0], [0.4, 0.2], [0.75, 0.55], [1, 1]],
};
/** Where the nose is let into the cab's side. */
export const SEAM = 7.7;
/** The panes' frames: from the pillar to the corner, their foot and head. */
export const SCREEN = { z: [0.185, 1.19], y: [2.605, 3.215] } as const;
/** The lip's top; how far it reaches ahead in the middle and at its corners (|z| 1.38). */
export const EAVE = 3.375;
export const LIP: readonly [number, number] = [7.935, 7.8];
/** The lip's face at (z, y). */
const lipX = (z: number, y: number): number => LIP[0] - 0.005 - ((LIP[0] - LIP[1]) * Math.abs(z)) / 1.378 - (0.068 * (y - HEAD_Y - 0.022)) / (EAVE - HEAD_Y - 0.022);
/** The paired lamps: centres |z| of the white and the red one, their height, their rims' radius, their plane. */
export const PAIR = { head: 0.809, tail: 0.549, y: 1.657, r: 0.112, x: 8.33 } as const;
/** The lamp over the crease: its height, its rim's radius and its plane. */
export const TOP_LAMP = { y: 2.262, r: 0.115, x: 8.445 } as const;
/** The number plate: half its width, its foot and head, its plane. */
export const PLATE = { z: 0.315, y: [1.495, 1.69], x: 8.295 } as const;
/** The headstock's face and the footplate's front edge over it. */
export const BEAM = 8.185, FOOTPLATE = 8.37;

export interface FrontPaint {
  /** The lamp housings' faces, the windscreens' rail, the figures on the plate. */
  lampPanel: string;
  screenRail: string;
  plateInk: string;
  number: string;
  /** DB's emblem under the crease. */
  db: boolean;
}

/** Words centred at (z, y) on end e, as triangles. */
export function wordAt(e: number, text: string, u: number, y: number, h: number, style: LetterStyle): Ring[] {
  const w = wordWidth(text, h, style), t = letters(text, e > 0 ? -(u - w / 2) : u - w / 2, y, h, e > 0, style), out: Ring[] = [];
  for (let i = 0; i + 2 < t.length; i += 3) out.push([t[i]!, t[i + 1]!, t[i + 2]!]);
  return out;
}

/** A stadium about (z, y), `half` between its centres, anticlockwise. */
function stadium(z: number, y: number, half: number, r: number): Ring {
  const out: Ring = [];
  for (let i = 0; i <= 6; i++) { const t = -Math.PI / 2 + (Math.PI * i) / 6; out.push([z + half + r * Math.cos(t), y + r * Math.sin(t)]); }
  for (let i = 0; i <= 6; i++) { const t = Math.PI / 2 + (Math.PI * i) / 6; out.push([z - half + r * Math.cos(t), y + r * Math.sin(t)]); }
  return out;
}

/** A round lamp facing ahead: the metal rim with its two clips, the dark ring, the lens. */
function lamp(m: MeshBuilder, e: number, lens: string, z: number, y: number, r: number, x: number, clips: "up" | "aside"): void {
  const n: Vec3 = [e, 0, 0], at = faceAt(e, x), turn = Math.PI / 12;
  m.scope("rim", () => {
    boss(m, "chrome", "x", ngon(12, r, turn, z, y), e * (x - 0.045), e * x);
    for (const k of [-1, 1]) {
      const [a, b] = side(k, r * 0.88, r * 1.24), [c, d] = side(e, x - 0.04, x - 0.012);
      if (clips === "up") block(m, "chrome", c, d, y + a, y + b, z - 0.04, z + 0.04);
      else block(m, "chrome", c, d, y - 0.04, y + 0.04, z + a, z + b);
    }
  });
  surfaceDecal(m, "lampRim", at, n, [ngon(12, r * 0.86, turn, z, y)], 0.003);
  surfaceDecal(m, lens, at, n, [ngon(12, r * 0.78, turn, z, y)], 0.006);
  if (lens === "lampHead") surfaceDecal(m, "reflector", at, n, [ngon(8, r * 0.3, 0, z, y)], 0.01);
}

function lamps(m: MeshBuilder, e: number, p: FrontPaint): void {
  const n: Vec3 = [e, 0, 0];
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right pair" : "left pair", () => {
      const z = s * 0.679, x = PAIR.x - 0.025;
      m.scope("housing", () => {
        m.sweep("body", "x", stadium(z, PAIR.y, 0.15, 0.19), e * 8.12, stadium(z, PAIR.y, 0.13, 0.165), e * x);
        surfaceDecal(m, p.lampPanel, faceAt(e, x), n, [stadium(z, PAIR.y, 0.13, 0.152)], 0.004);
      });
      m.scope("headlight", () => lamp(m, e, "lampHead", s * PAIR.head, PAIR.y, PAIR.r, PAIR.x, "up"));
      m.scope("tail lamp", () => lamp(m, e, "lampRed", s * PAIR.tail, PAIR.y, PAIR.r, PAIR.x, "up"));
    });
  m.scope("top lamp", () => {
    // the box stands out of the bevel with an upright face, the lamp before it
    const { y, r, x } = TOP_LAMP, f = x - 0.035;
    m.scope("box", () => m.sweep("body", "x", roundRect(-0.175, 0.175, y - 0.14, y + 0.13, 0.05, 1), e * 8.1, roundRect(-0.155, 0.155, y - 0.125, y + 0.115, 0.05, 1), e * f));
    lamp(m, e, "lampHead", 0, y, r, x, "aside");
  });
}

function screens(m: MeshBuilder, e: number, p: FrontPaint): void {
  const at = onCab(NEZ, e), n: Vec3 = [e, 0, 0], { z: [z0, z1], y: [y0, y1] } = SCREEN;
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right pane" : "left pane", () => {
      const ring = (k: number): Ring => { const [a, b] = side(s, z0 + k, z1 - k); return rect(a, y0 + k, b, y1 - k); };
      m.scope("frame", () => surfacePanel(m, "rubber", at, n, ring(0), -0.005, 0.024));
      m.scope("glass", () => surfacePanel(m, "glass", at, n, ring(0.05), 0.01, 0.03));
      m.scope("hinges", () => {
        for (const y of [2.7, 2.87]) surfacePanel(m, "wiper", at, n, rect(s * 0.15 - 0.035, y, s * 0.15 + 0.035, y + 0.02), 0, 0.034);
      });
      m.scope("wiper", () => {
        // out of a dark notch in the lip, parked across the pane toward its lower corner
        const top: Vec3 = [e * 7.925, 3.285, s * 0.66], mid: Vec3 = at(s * 0.845, 3.06, 0.06), low: Vec3 = at(s * 1.075, 2.81, 0.045);
        surfaceDecal(m, "notch", (z, y, d) => [e * (lipX(z, y) + d), y, z], n, [rect(s * 0.66 - 0.075, HEAD_Y + 0.03, s * 0.66 + 0.075, EAVE - 0.035)], 0.004);
        block(m, "wiper", ...side(e, 7.84, 7.93), 3.275, 3.315, s * 0.66 - 0.025, s * 0.66 + 0.025);
        m.rod("wiper", top, mid, 0.017, 4);
        m.rod("wiperBlade", mid, low, 0.012, 4);
      });
    });
  m.scope("marker box", () => {
    // the box of the two small marker lamps on the pillar, under its bent grip
    const x = cabX(NEZ, 3.05, 0), f = x + 0.13;
    block(m, "screenBox", ...side(e, x - 0.05, f), 2.965, 3.13, -0.115, 0.115);
    surfaceDecal(m, "socket", faceAt(e, f), n, [rect(-0.09, 2.985, -0.01, 3.1), rect(0.01, 2.985, 0.09, 3.1)], 0.004);
    bentRod(m, "wiper", [[e * (x - 0.02), 3.165, -0.13], [e * (f + 0.03), 3.165, -0.13], [e * (f + 0.03), 3.165, 0.13], [e * (x - 0.02), 3.165, 0.13]], 0.011, 4);
    surfaceDecal(m, "lampRim", at, n, [rect(-0.012, 2.64, 0.012, 2.94)], 0.006);
  });
  m.scope("handrail", () => {
    // along the panes' foot on four posts, its ends turned down on to the shelf
    const y = 2.575, x = (z: number): number => cabX(NEZ, y, z) + 0.1;
    bentRod(m, p.screenRail, [[e * (x(1.17) + 0.05), 2.455, -1.26], [e * (x(1.17) + 0.01), y, -1.17], [e * x(0), y, 0], [e * (x(1.17) + 0.01), y, 1.17], [e * (x(1.17) + 0.05), 2.455, 1.26]], 0.017, 5);
    for (const z of [-1.06, -0.37, 0.37, 1.06]) m.rod(p.screenRail, [e * x(Math.abs(z)), y, z], [e * (x(Math.abs(z)) + 0.01), 2.475, z], 0.013, 4, false);
  });
}

function plates(m: MeshBuilder, e: number, p: FrontPaint): void {
  const n: Vec3 = [e, 0, 0], { z, y, x } = PLATE, at = faceAt(e, x);
  m.scope("number plate", () => {
    m.sweep("body", "x", rect(-z - 0.01, y[0] - 0.01, z + 0.01, y[1] + 0.012), e * 8.2, rect(-z, y[0], z, y[1]), e * x);
    surfaceDecal(m, "plateEdge", at, n, [rect(-z + 0.03, y[0] + 0.027, z - 0.03, y[1] - 0.027)], 0.003);
    surfaceDecal(m, "body", at, n, [rect(-z + 0.038, y[0] + 0.035, z - 0.038, y[1] - 0.035)], 0.006);
    surfaceDecal(m, p.plateInk, at, n, wordAt(e, p.number, 0, (y[0] + y[1]) / 2 - 0.045, 0.09, { weight: 0.17, width: 0.82, gap: p.db ? 0.18 : 0.42 }), 0.01);
  });
  m.scope("board holders", () => {
    // for a tail board, in the nose's paint, outboard of the lamps
    for (const s of [-1, 1]) {
      block(m, "body", ...side(e, 7.95, 8.32), 1.505, 1.705, ...side(s, 1.105, 1.205));
      block(m, "body", ...side(e, 8.32, 8.4), 1.54, 1.6, ...side(s, 1.12, 1.19));
    }
  });
  if (p.db) m.scope("db emblem", () => {
    const w = 0.43, h = 0.295, y0 = 1.815, t = 0.026;
    nosePaint(m, "emblem", NEZ, e, [roundRect(-w / 2, w / 2, y0, y0 + h, 0.05, 2)], 0.004);
    nosePaint(m, "body", NEZ, e, [roundRect(-w / 2 + t, w / 2 - t, y0 + t, y0 + h - t, 0.035, 2)], 0.008);
    nosePaint(m, "emblem", NEZ, e, [roundRect(-w / 2 + 2 * t, w / 2 - 2 * t, y0 + 2 * t, y0 + h - 2 * t, 0.02, 2)], 0.012);
    nosePaint(m, "body", NEZ, e, wordAt(e, "DB", 0, y0 + 0.073, h - 0.146, { weight: 0.22, width: 0.85, gap: 0.16 }), 0.016);
  });
}

/** What stands on the nose and the cab front at end e. */
export function ns1700Front(m: MeshBuilder, e: number, p: FrontPaint): void {
  m.scope("windscreen", () => screens(m, e, p));
  m.scope("lamps", () => lamps(m, e, p));
  plates(m, e, p);
  m.scope("footplate", () => {
    // one chequered plate across the whole front on five brackets, its steel edge worn bright
    const q: Ring = [[7.98, -1.46], [8.235, -1.46], [8.3, -1.34], [FOOTPLATE, -0.9], [FOOTPLATE, 0.9], [8.3, 1.34], [8.235, 1.46], [7.98, 1.46]];
    const plan: Ring = e > 0 ? [...q].reverse() : q.map(([x, z]): [number, number] => [-x, z]);
    m.prism("tread", plan, FOOT - 0.045, FOOT - 0.008);
    m.cap("tread", plan, FOOT - 0.045, false);
    surfaceDecal(m, "treadEdge", faceAt(e, FOOTPLATE), [e, 0, 0], [rect(-0.89, FOOT - 0.038, 0.89, FOOT - 0.016)], 0.003);
    for (const z of [-1.3, -0.78, -0.17, 0.17, 0.78, 1.3]) m.scope("bracket", () => {
      const r: Ring = [[e * (BEAM - 0.01), 1.27], [e * (Math.abs(z) > 1 ? 8.27 : 8.33), FOOT - 0.047], [e * (BEAM - 0.01), FOOT - 0.047]];
      m.sweep("sill", "z", r, z - 0.011, r, z + 0.011);
    });
  });
  m.scope("seam", () => {
    for (const s of [-1, 1]) {
      const h = 0.009, zs = (y: number): number => { for (let i = 1; i < NEZ.nose.length; i++) { const [a, b] = [NEZ.nose[i - 1]!, NEZ.nose[i]!]; if (y <= b[0]) return a[2] + ((b[2] - a[2]) * (y - a[0])) / (b[0] - a[0]); } return 1.3 - (0.06 * (y - 2.44)) / (SHELF - 2.44); };
      const rows = [FOOT, 2.19, 2.28, 2.39, 2.44, SHELF - 0.02], pts: Vec3[] = [];
      for (let i = 1; i < rows.length; i++) {
        const v = (x: number, y: number): Vec3 => [e * x, y + (y > 2.42 ? 0.004 : 0), s * (zs(y) + 0.004)], [a, b] = [rows[i - 1]!, rows[i]!];
        pts.push(v(SEAM - h, a), v(SEAM + h, a), v(SEAM + h, b), v(SEAM - h, a), v(SEAM + h, b), v(SEAM - h, b));
      }
      m.facets("groove", pts, [0, 0.3, s]);
      const [u0, u1] = side(e, SEAM + h, 8.02);
      surfaceDecal(m, "groove", wallAt(s, W), [0, 0, s], [rect(u0, FOOT, u1, FOOT + 0.012)], 0.004);
    }
  });
}
