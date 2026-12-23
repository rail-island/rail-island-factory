// The glass-fibre body of the Skoda 47E "laminatka" (CD 230, 240, 340): its shell, face, sides
// and roof. Measured in three photographs at once through cameras fitted to a few pixels
// (photo-230-029-side, photo-340-062-three-quarter, photo-230-025-front; assets/cd-230/SOURCES.md):
// the nose turns into the side over 0.85 m, the panes run from the centre pillar 1.5 m round the
// corner, end 0.45 m behind the nose's tip line at the door and slope back over their upper corner.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import { bandAt, lettering, letteringWidth, type Band } from "./cd163.ts";
import {
  drawShell, makeSkin, mirrored, nosePanel, onNose, roundRect, sideDecal, sidePanel, sideZ,
  type Paint, type Profile, type Region, type SY, type Skin,
} from "./cd230Skin.ts";
import { beamFittings, rect, switchgear, type Cd230Livery } from "./cd230Gear.ts";

export const LAM_SOLE = 0.9; // the sole's lower edge
const Y_BEAM = 1.25; // the buffer beam's top, where the nose stands
const Y_STEP = 1.6; // the sole's top behind the cab's corner
const Y_ROOF = 4.0;
const BEAM_X = 7.7;

// The nose's centre line: a lower face nearly upright, the lip a ridge 0.12 m proud, the
// windscreen raked 0.1 m over its height, the brow, and the roof rolling down to it.
const LAM_TIP: Profile = [
  [1.25, 7.6], [1.88, 7.64], [2.07, 7.77], [2.26, 7.69], [2.5, 7.665], [3.4, 7.57], [3.73, 7.5], [3.8, 7.36], [3.9, 7.05], [Y_ROOF, 6.6],
];
// Half the width: 3.0 m to the waist with the lip 2.5 cm proud, then leaning in.
const LAM_HALF: Profile = [
  [1.25, 1.5], [1.88, 1.5], [1.92, 1.525], [2.22, 1.525], [2.26, 1.5], [2.5, 1.485], [3.4, 1.385], [3.73, 1.24], [3.8, 1.15], [3.9, 0.98], [Y_ROOF, 0.6],
];
const LAM_SETBACK = 0.85;
/** The shell's bands: the lip with its two painted lines, the waist, the roof's edge. */
export const LIP = [1.88, 1.92, 2.07, 2.22, 2.26] as const;
export const WAIST = 2.5;
export const ROOF_EDGE = 3.73;
const HEIGHTS = [Y_BEAM, Y_STEP, ...LIP, WAIST, 3.4, ROOF_EDGE, 3.8, 3.9, Y_ROOF];

const LAMINATE: Skin = makeSkin(LAM_TIP, LAM_HALF, LAM_SETBACK, [0, 0.16, 0.31, 0.45, 0.56, 0.66, 0.75, 0.83, 0.91, 1]);

const stripName = (bands: readonly Band[], b: Band): string => `band ${bands.indexOf(b)}`;
/** The lip's side colours run round the corner as far as the oval grilles. */
const LIP_TURN = 0.6;

function shell(m: MeshBuilder, l: Cd230Livery): void {
  const paint = (region: Region, y: number, f: number): Paint => {
    if (region === "front" || region === "rear") {
      if (f > LIP_TURN && y > LIP[0] && y < LIP[4]) return { strip: `lip ${stripName(l.side, bandAt(l.side, y))}`, mat: bandAt(l.side, y)[2] };
      const b = bandAt(l.face, y);
      return { strip: stripName(l.face, b), mat: b[2] };
    }
    const b = bandAt(l.side, y);
    return { strip: stripName(l.side, b), mat: b[2] };
  };
  drawShell(m, LAMINATE, { heights: HEIGHTS, cabX: null, paint, step: [Y_BEAM, Y_STEP], cap: "roof" });
}

/** The sole from 0.9 to 1.25 m, running on past the nose to the buffer beam. */
function sole(m: MeshBuilder, l: Cd230Livery): void {
  const r: Ring = [[BEAM_X, -1.24], [6.85, -1.5], [-6.85, -1.5], [-BEAM_X, -1.24], [-BEAM_X, 1.24], [-6.85, 1.5], [6.85, 1.5], [BEAM_X, 1.24]];
  m.prism(l.frame, r, LAM_SOLE, Y_BEAM);
  m.cap("underframe", r, LAM_SOLE, false);
}

// --- the face -----------------------------------------------------------------------------

// (s, y) outlines of the +z half, s from the centre line; three photographs agree within 5 cm.
const PANE: readonly SY[] = [
  [0.17, 2.57], [1.3, 2.57], [1.42, 2.62], [1.49, 2.73], [1.505, 2.88], [1.465, 3.02], [1.38, 3.2], [1.26, 3.36], [1.12, 3.465], [0.9, 3.51], [0.17, 3.51], [0.1, 3.44], [0.1, 2.64],
];
const PANE_GLASS: readonly SY[] = [
  [0.18, 2.6], [1.29, 2.6], [1.4, 2.645], [1.46, 2.745], [1.475, 2.875], [1.435, 3.01], [1.355, 3.185], [1.24, 3.34], [1.105, 3.437], [0.89, 3.48], [0.18, 3.48], [0.13, 3.43], [0.13, 2.65],
];
const SURROUND_HALF: readonly SY[] = [
  [1.37, WAIST + 0.01], [1.51, 2.6], [1.565, 2.75], [1.575, 2.9], [1.525, 3.06], [1.43, 3.25], [1.3, 3.45], [1.13, 3.64], [1.02, 3.72],
];
const VENT: readonly SY[] = [[0.27, 3.575], [1.02, 3.56], [1.06, 3.59], [0.96, 3.68], [0.88, 3.7], [0.3, 3.7]];

function face(m: MeshBuilder, e: number, l: Cd230Livery): void {
  const sk = LAMINATE;
  m.scope("windscreen", () => {
    // one moulded surround carries both panes, the pillar and the brow with its vents
    const around: SY[] = [...SURROUND_HALF, ...SURROUND_HALF.map((_, i): SY => {
      const p = SURROUND_HALF[SURROUND_HALF.length - 1 - i]!;
      return [-p[0], p[1]];
    })];
    m.scope("surround", () => nosePanel(m, sk, "surround", e, around, -0.02, 0.015));
    // the strip over the joint between the panes
    m.scope("pillar", () => nosePanel(m, sk, "surround", e, [[-0.07, 2.56], [0.07, 2.56], [0.07, 3.54], [-0.07, 3.54]], 0, 0.032));
    for (const s of [-1, 1])
      m.scope(s > 0 ? "right pane" : "left pane", () => {
        m.scope("rubber", () => nosePanel(m, sk, "rubber", e, mirrored(PANE, s), 0, 0.022));
        m.scope("glass", () => nosePanel(m, sk, "glass", e, mirrored(PANE_GLASS, s), 0, 0.027, { walls: false }));
        // the wiper hangs from the pane's head
        m.scope("wiper", () => {
          const at = (u: number, y: number, d: number): Vec3 => onNose(sk, e, s * u, y, d).p;
          m.rod("rubber", at(0.42, 3.54, 0.06), at(0.68, 3.16, 0.07), 0.014, 4, false);
          m.rod("rubber", at(0.6, 3.34, 0.055), at(0.78, 2.9, 0.055), 0.012, 4, false);
        });
      });
    m.scope("sill", () => nosePanel(m, sk, "handrail", e, [[-1.36, 2.515], [1.36, 2.515], [1.36, 2.545], [-1.36, 2.545]], 0, 0.05));
  });
  m.scope("vents", () => {
    for (const s of [-1, 1]) m.scope(s > 0 ? "right" : "left", () => nosePanel(m, sk, "louvre", e, mirrored(VENT, s), 0, 0.022, { walls: false }));
  });
  m.scope("headlight", () => headlight(m, e, l));
  // the oval grilles that end the lip's silver band at the corners
  m.scope("lip grilles", () => {
    for (const s of [-1, 1])
      m.scope(s > 0 ? "right" : "left", () => {
        nosePanel(m, sk, "silver", e, mirrored(roundRect(0.85, 1.43, 1.92, 2.22, 0.15, 3), s), -0.03, 0.03);
        m.scope("louvre", () => nosePanel(m, sk, "lipGrille", e, mirrored(roundRect(0.885, 1.4, 1.95, 2.19, 0.12, 2), s), 0, 0.035, { walls: false }));
        for (const [i, y] of [1.985, 2.025, 2.09, 2.13].entries()) {
          const cut = i === 0 || i === 3 ? 0.07 : 0.03;
          m.scope("slat", () => nosePanel(m, sk, "silver", e, mirrored([[0.885 + cut, y], [1.4 - cut, y], [1.4 - cut, y + 0.016], [0.885 + cut, y + 0.016]], s), 0, 0.039, { walls: false }));
        }
      });
  });
  m.scope("lamps", () => {
    for (const s of [-1, 1])
      m.scope(s > 0 ? "right" : "left", () => {
        m.scope("housing", () => nosePanel(m, sk, "rim", e, mirrored([[0.385, 1.53], [0.9, 1.53], [0.94, 1.76], [0.385, 1.76]], s), -0.02, 0.025));
        m.scope("cover", () => nosePanel(m, sk, "lampCover", e, mirrored([[0.41, 1.555], [0.88, 1.555], [0.912, 1.735], [0.41, 1.735]], s), 0, 0.031, { walls: false }));
        m.scope("lens", () => nosePanel(m, sk, "lampHead", e, mirrored(roundRect(0.5, 0.67, 1.57, 1.72, 0.07, 2), s), 0, 0.038, { walls: false }));
        // the step under the lamp: a bar on two brackets off the beam
        m.scope("step", () => {
          nosePanel(m, sk, l.frame, e, mirrored([[0.46, 1.44], [1.0, 1.44], [1.0, 1.475], [0.46, 1.475]], s), -0.02, 0.15);
          for (const u of [0.56, 0.9]) {
            const p = onNose(sk, e, s * u, 1.4, 0.1).p;
            block(m, l.frame, p[0] - 0.02, p[0] + 0.02, Y_BEAM - 0.02, 1.445, p[2] - 0.02, p[2] + 0.02);
          }
        });
        m.scope("lamp iron", () => {
          const p = onNose(sk, e, s * 1.12, 1.4, 0.07).p;
          m.rod("steel", [p[0], Y_BEAM - 0.02, p[2]], [p[0], 1.86, p[2]], 0.017, 5);
        });
      });
  });
  m.scope("number plate", () => {
    const w = letteringWidth(l.number, 0.062, 0.016);
    if (l.frontPlate === "between") {
      m.scope("housing", () => nosePanel(m, sk, "white", e, [[-0.355, 1.55], [0.355, 1.55], [0.355, 1.74], [-0.355, 1.74]], -0.02, 0.03));
      nosePanel(m, sk, "plate", e, [[-0.34, 1.565], [0.34, 1.565], [0.34, 1.725], [-0.34, 1.725]], 0, 0.034, { walls: false });
      m.facets("white", lettering(l.number, e > 0 ? -w / 2 : w / 2, 1.585, 0.12, 0.062, 0.016, e < 0).map(([u, v]) => onNose(sk, e, -u, v, 0.04).p), [e, 0, 0]);
      return;
    }
    // the 240s and the 340 carry it on the beam's edge; a socket cover fills the gap between the lamps
    m.scope("housing", () => {
      const x0 = Math.min(e * (BEAM_X - 0.03), e * (BEAM_X + 0.03)), x1 = Math.max(e * (BEAM_X - 0.03), e * (BEAM_X + 0.03));
      block(m, "plate", x0, x1, 1.2, 1.4, -0.38, 0.38);
    });
    // the white line round it, and the red field inside
    for (const [mat, d, k] of [["white", 0.034, 0.004], ["plate", 0.039, 0.018]] as const) {
      const x = e * (BEAM_X + d), y0 = 1.2 + k, y1 = 1.4 - k, z = 0.38 - k;
      m.facets(mat, [[x, y0, -z], [x, y0, z], [x, y1, z], [x, y0, -z], [x, y1, z], [x, y1, -z]], [e, 0, 0]);
    }
    m.facets("white", lettering(l.number, e > 0 ? -w / 2 : w / 2, 1.24, 0.12, 0.062, 0.016, e < 0).map(([u, v]): Vec3 => [e * (BEAM_X + 0.044), v, -u]), [e, 0, 0]);
    m.scope("socket cover", () => nosePanel(m, sk, bandAt(l.face, 1.7)[2], e, [[-0.34, 1.53], [0.34, 1.53], [0.34, 1.76], [-0.34, 1.76]], -0.02, 0.05));
  });
  m.scope("trim", () => nosePanel(m, sk, l.trim, e, [[-1.66, 1.25], [1.66, 1.25], [1.66, 1.29], [-1.66, 1.29]], -0.01, 0.016));
}

/** The round headlight housing in the brow, its hump running back into the roof. */
function headlight(m: MeshBuilder, e: number, l: Cd230Livery): void {
  const Y = 3.8, R = 0.235, x = 7.6;
  const front = ngon(14, R, 0, 0, Y);
  // the hump: a round front that flattens and widens toward the crown
  m.scope("hump", () => {
    const back: Ring = front.map(([z, y]): [number, number] => [(z / R) * 0.62, 3.85 + ((y - Y) / R) * 0.145]);
    m.sweep("roof", "x", back, e * 6.3, front, e * (x - 0.1), false);
  });
  m.scope("housing", () => m.sweep("surround", "x", front, e * (x - 0.1), front, e * x));
  m.scope("lens", () => {
    const disc = (mat: string, r: number, z: number, d: number): void => {
      const q = ngon(14, r, 0, z, Y);
      m.sweep(mat, "x", q, e * (x + d - 0.018), q, e * (x + d));
    };
    disc("rubber", R * 0.88, 0, 0.012);
    if (l.headlamp === "single") disc("headlamp", R * 0.78, 0, 0.02);
    else for (const z of [-0.095, 0.095]) disc("lampHead", 0.078, z, 0.02);
  });
}

/** The plough: a curved apron with slots, its lower edge often in the warning yellow. */
function plough(m: MeshBuilder, e: number, l: Cd230Livery): void {
  const ring = (front: number, hw: number, back: number, bw: number): Ring => {
    const r: Ring = e > 0
      ? [[front, -hw], [back, -bw], [back, bw], [front, hw]]
      : [[-back, -bw], [-front, -hw], [-front, hw], [-back, bw]];
    return r;
  };
  const top = ring(7.52, 1.0, 6.98, 1.38), foot = ring(7.62, 0.92, 7.28, 1.14), mid = ring(7.6, 0.936, 7.22, 1.18);
  m.loft(l.ploughEdge ?? l.plough, foot, 0.2, mid, 0.34, false);
  m.loft(l.plough, mid, 0.34, top, LAM_SOLE, false);
  m.cap("underframe", foot, 0.2, false);
  // the apron's face at height y
  const fx = (y: number): number => 7.6 - ((y - 0.34) / (LAM_SOLE - 0.34)) * 0.08 + 0.005;
  m.scope("holes", () => {
    const pts: Vec3[] = [];
    const slot = (z: number, y0: number, y1: number, w: number): void => {
      const q: Vec3[] = [[e * fx(y0), y0, z - w], [e * fx(y0), y0, z + w], [e * fx(y1), y1, z + w], [e * fx(y1), y1, z - w]];
      pts.push(q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!);
    };
    for (const s of [-1, 1]) {
      for (const z of [0.26, 0.42, 0.58, 0.74]) slot(s * z, 0.54, 0.76, 0.045);
      for (const z of [0.2, 0.66]) slot(s * z, 0.37, 0.48, 0.04);
    }
    m.facets("louvre", pts, [e, 0, 0]);
  });
}

// --- the sides ----------------------------------------------------------------------------

// six machine-room windows of one size, evenly spaced (1.44 m apart, 1.36 m wide)
const WINDOW_PITCH = 1.44;
const WINDOW_HALF = 0.68;
export const LAM_WINDOWS = [2.5, 1.5, 0.5, -0.5, -1.5, -2.5].map((k): [number, number] => [k * WINDOW_PITCH - WINDOW_HALF, k * WINDOW_PITCH + WINDOW_HALF]);
/** The louvred band: 10.3 m long, close under the windows. */
export const LAM_GRILLE = { x: 5.14, y0: 2.53, y1: 3.33 } as const;
const RIB = 0.05; // the louvres' pitch, m
const DOOR = [5.89, 6.65] as const;
const RAILS = [5.85, 6.69] as const;
const PORTHOLE = { x: 6.25, y: 2.93, rx: 0.29, ry: 0.35 };

function cut(x0: number, x1: number, y0: number, y1: number, r: number): Ring {
  return [[x0 + r, y0], [x1 - r, y0], [x1, y0 + r], [x1, y1 - r], [x1 - r, y1], [x0 + r, y1], [x0, y1 - r], [x0, y0 + r]];
}

/** A band of upright louvres on side s: a dark panel with fine ribs over its whole length. */
export function louvres(m: MeshBuilder, sk: Skin, s: number, x: number, y0: number, y1: number, d: number): void {
  sidePanel(m, sk, "grille", s, rect(-x, y0, x, y1), d);
  m.scope("ribs", () => {
    const n = Math.round((2 * x) / RIB);
    const ribs: Ring[] = [];
    for (let i = 0; i < n; i++) {
      const c = -x + (2 * x * (i + 0.5)) / n;
      ribs.push(rect(c - 0.012, y0 + 0.01, c + 0.012, y1 - 0.01));
    }
    sideDecal(m, sk, "grilleRib", s, ribs, d + 0.006);
  });
}

/** The number plate on the side wall, centred at (x, y). */
export function sidePlate(m: MeshBuilder, sk: Skin, l: Cd230Livery, s: number, x: number, y: number): void {
  sidePanel(m, sk, "plate", s, rect(x - 0.44, y - 0.1, x + 0.44, y + 0.1), 0.02);
  const w = letteringWidth(l.number, 0.06, 0.016);
  m.facets("white", lettering(l.number, s < 0 ? x + w / 2 : x - w / 2, y - 0.065, 0.13, 0.06, 0.016, s < 0).map(([u, v]): Vec3 => [u, v, sideZ(sk, s, v, 0.026)]), [0, 0, s]);
}

/** The two recessed steps in the sole under a cab door. */
export function soleSteps(m: MeshBuilder, sk: Skin, s: number, e: number): void {
  const x0 = Math.min(e * 5.95, e * 6.38), x1 = Math.max(e * 5.95, e * 6.38);
  for (const y of [1.31, 1.02]) {
    sideDecal(m, sk, "louvre", s, [cut(x0, x1, y, y + 0.15, 0.03)], 0.005);
    sidePanel(m, sk, "tread", s, rect(x0 + 0.02, y, x1 - 0.02, y + 0.025), 0.02, 0.03);
  }
}

function sides(m: MeshBuilder, l: Cd230Livery): void {
  const sk = LAMINATE;
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right side" : "left side", () => {
      m.scope("grille", () => {
        const g = LAM_GRILLE;
        m.scope("housing", () => sidePanel(m, sk, "grilleFrame", s, rect(-g.x - 0.03, g.y0 - 0.03, g.x + 0.03, g.y1 + 0.03), 0.012));
        louvres(m, sk, s, g.x, g.y0, g.y1, 0.02);
      });
      m.scope("windows", () => {
        for (const [i, w] of LAM_WINDOWS.entries())
          m.scope(`window ${i + 1}`, () => {
            sidePanel(m, sk, "lightRim", s, cut(w[0], w[1], 3.41, 3.64, 0.05), 0.012);
            m.scope("glass", () => sideDecal(m, sk, "glass", s, [cut(w[0] + 0.03, w[1] - 0.03, 3.435, 3.615, 0.04)], 0.018));
          });
      });
      m.scope("number plate", () => sidePlate(m, sk, l, s, 0.05, 1.77));
      // the moulding on the sole's edge, stepping down to the beam at the cab's corners
      m.scope("trim", () => {
        m.scope("strip", () => sidePanel(m, sk, l.trim, s, rect(-6.74, 1.575, 6.74, 1.62), 0.014));
        for (const e of [-1, 1]) m.rod(l.trim, [e * 6.73, 1.6, s * 1.5], [e * 6.93, 1.26, s * 1.475], 0.02, 5);
      });
      // the joint between the cab module and the machine room
      m.scope("joints", () => sideDecal(m, sk, "rubber", s, [-1, 1].map((e) => rect(e * 5.27 - 0.012, 1.62, e * 5.27 + 0.012, 3.72)), 0.004));
      m.scope("gutter", () => {
        const y0 = ROOF_EDGE, y1 = ROOF_EDGE + 0.05;
        const z = side(s, 1.2, 1.31);
        block(m, "gutter", -6.5, 6.5, y0, y1, z[0], z[1]);
        for (const e of [-1, 1]) {
          const q: Ring = [[6.5, 1.31], [7.12, 1.06], [7.12, 0.98], [6.5, 1.2]];
          const r = q.map(([x, w]): [number, number] => [e * x, s * w]);
          const flip: Ring = [r[3]!, r[2]!, r[1]!, r[0]!];
          m.prism("gutter", e * s > 0 ? r : flip, y0, y1);
          m.cap("gutter", e * s > 0 ? r : flip, y0, false);
        }
      });
      for (const e of [-1, 1])
        m.scope(e > 0 ? "front cab" : "rear cab", () => {
          const d0 = Math.min(e * DOOR[0], e * DOOR[1]), d1 = Math.max(e * DOOR[0], e * DOOR[1]);
          m.scope("door", () => {
            sideDecal(m, sk, "rubber", s, [rect(d0, 1.66, d1, 1.69), rect(d0, 3.33, d1, 3.36), rect(d0, 1.69, d0 + 0.03, 3.33), rect(d1 - 0.03, 1.69, d1, 3.33)], 0.005);
            // the drip strip over it
            sidePanel(m, sk, l.side[l.side.length - 2]![2], s, rect(d0 - 0.06, 3.36, d1 + 0.12, 3.395), 0.05, 0.06);
            m.scope("handle", () => sideDecal(m, sk, "louvre", s, [rect(e * 6.52 - 0.08, 2.24, e * 6.52 + 0.08, 2.4)], 0.032));
          });
          m.scope("porthole", () => {
            const ring = (k: number): Ring => ngon(16, 1, 0, 0, 0).map(([u, v]): [number, number] => [e * PORTHOLE.x + u * (PORTHOLE.rx - k), PORTHOLE.y + v * (PORTHOLE.ry - k)]);
            sidePanel(m, sk, "porthole", s, ring(0), 0.016);
            m.scope("glass", () => sideDecal(m, sk, "glass", s, [ring(0.05)], 0.023));
          });
          m.scope("handrails", () => {
            for (const x of RAILS) {
              const ys = [1.7, 2.3, 3.17];
              for (let i = 1; i < ys.length; i++) m.rod("handrail", [e * x, ys[i - 1]!, sideZ(sk, s, ys[i - 1]!, 0.03)], [e * x, ys[i]!, sideZ(sk, s, ys[i]!, 0.03)], 0.019, 6);
              for (const y of [1.72, 3.15]) block(m, "handrail", e * x - 0.014, e * x + 0.014, y - 0.014, y + 0.014, ...side(s, Math.abs(sideZ(sk, s, y, -0.01)), Math.abs(sideZ(sk, s, y, 0.03))));
            }
          });
          m.scope("steps", () => soleSteps(m, sk, s, e));
        });
    });
}

// --- the roof -----------------------------------------------------------------------------

function roof(m: MeshBuilder, l: Cd230Livery, pantographs: () => void): void {
  pantographs();
  // the 240 family's box takes the room ahead of the middle, and its gear stands further back
  switchgear(m, l.roofBox ? -0.75 : -0.1, Y_ROOF);
  if (l.roofBox)
    m.scope("roof box", () => {
      // photo-340-062: 1.35 m along the roof, 1.3 m wide, its louvres on both slanted sides
      const x0 = 1.14, x1 = 2.5, y0 = Y_ROOF - 0.12, y1 = 4.46;
      const sec: Ring = [[-0.72, y0], [0.72, y0], [0.6, y1], [-0.6, y1]];
      m.sweep("roofBox", "x", sec, x0, sec, x1);
      for (const s of [-1, 1])
        for (let i = 0; i < 6; i++) {
          const a = 4.02 + i * 0.07, b = a + 0.045;
          const z = (y: number): number => s * (0.72 - (0.12 * (y - y0)) / (y1 - y0) + 0.006);
          m.facets("louvre", [[x0 + 0.06, a, z(a)], [x1 - 0.06, a, z(a)], [x1 - 0.06, b, z(b)], [x0 + 0.06, a, z(a)], [x1 - 0.06, b, z(b)], [x0 + 0.06, b, z(b)]], [0, 0, s]);
        }
    });
  m.scope("aerials", () => {
    for (const e of [-1, 1]) m.rod("aerial", [e * 6.75, 3.9, e * 0.55], [e * 6.75, 4.22, e * 0.55], 0.035, 6);
  });
}

/** The body with its roof gear; `pantographs` draws the collectors among it. */
export function laminateBody(m: MeshBuilder, l: Cd230Livery, pantographs: () => void): void {
  m.scope("body", () => {
    m.scope("shell", () => shell(m, l));
    m.scope("frame", () => sole(m, l));
  });
  m.scope("sides", () => sides(m, l));
  for (const e of [-1, 1])
    m.scope(e > 0 ? "front cab" : "rear cab", () => {
      m.scope("face", () => face(m, e, l));
      beamFittings(m, e, BEAM_X);
      m.scope("plough", () => plough(m, e, l));
    });
  m.scope("roof equipment", () => roof(m, l, pantographs));
}
