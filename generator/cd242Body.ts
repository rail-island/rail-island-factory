// The steel body of the CD 242 (S 499.02, Skoda 73E), the laminatka's sister with a cab of its own:
// two framed flat windscreens under a round roof with the headlight in a hump, paired round lamps
// in one raised moulding across the nose, upright walls, windows in pairs, no lip and no portholes. Measured
// on photo-cz-class-242-238-4-obr-01 and -obr-04 and photo-cd-242-205-3-karlovy-vary through
// cameras fitted together (assets/cd-230/SOURCES.md).

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import { bandAt, emblem, lettering, letteringWidth, type Band } from "./cd163.ts";
import {
  drawShell, makeSkin, mirrored, nosePanel, noseX, onNose, roundRect, sideDecal, sidePanel, sideZ,
  type Paint, type Profile, type Region,
} from "./cd230Skin.ts";
import { beamFittings, rect, switchgear, type Cd230Livery } from "./cd230Gear.ts";
import { louvres, sidePlate, soleSteps } from "./cd230Body.ts";

export const STEEL_SOLE = 0.91;
const Y_BEAM = 1.385; // the buffer beam's top, where the nose stands
const BEAM_X = 7.65;
const Y_CANT = 3.38; // the roof's edge
export const STEEL_ROOF = 3.96;

const STEEL_TIP: Profile = [[Y_BEAM, 7.5], [2.5, 7.54], [Y_CANT, 7.42]];
const STEEL_HALF: Profile = [[Y_BEAM, 1.5], [2.1, 1.5], [Y_CANT, 1.47]];
const STEEL_SETBACK = 0.8;
const STEPS = [0, 0.2, 0.4, 0.58, 0.72, 0.84, 0.93, 1];
const WALL = makeSkin(STEEL_TIP, STEEL_HALF, STEEL_SETBACK, STEPS);
// the roof overhangs the walls and curves in to the crown on all four sides
const ROOF_TIP: Profile = [[3.34, 7.39], [Y_CANT, 7.47], [3.5, 7.45], [3.64, 7.35], [3.78, 7.14], [3.88, 6.84], [STEEL_ROOF, 6.3]];
const ROOF_HALF: Profile = [[3.34, 1.44], [Y_CANT, 1.52], [3.5, 1.5], [3.64, 1.39], [3.78, 1.16], [3.88, 0.86], [STEEL_ROOF, 0.4]];
const ROOF = makeSkin(ROOF_TIP, ROOF_HALF, STEEL_SETBACK, STEPS);

const stripName = (bands: readonly Band[], b: Band): string => `band ${bands.indexOf(b)}`;

function shell(m: MeshBuilder, l: Cd230Livery): void {
  const bandsOf = (region: Region): readonly Band[] => (region === "side" ? l.side : region === "cab" ? l.cab ?? l.side : l.face);
  const heights = [Y_BEAM, 2.1, 2.5, Y_CANT];
  for (const bands of [l.side, l.cab ?? l.side, l.face])
    for (const b of bands) for (const h of [b[0], b[1]]) if (h > Y_BEAM && h < Y_CANT && !heights.includes(h)) heights.push(h);
  heights.sort((a, b) => a - b);
  const paint = (region: Region, y: number): Paint => {
    const bands = bandsOf(region), b = bandAt(bands, y);
    return { strip: stripName(bands, b), mat: b[2] };
  };
  m.scope("walls", () => drawShell(m, WALL, { heights, cabX: 5.32, paint, cap: "roof" }));
  m.scope("roof", () => drawShell(m, ROOF, { heights: ROOF_TIP.map((p) => p[0]), cabX: null, paint: () => ({ strip: "band", mat: "roof" }), cap: "roof" }));
}
function sole(m: MeshBuilder, l: Cd230Livery): void {
  const r: Ring = [[BEAM_X, -1.26], [6.75, -1.5], [-6.75, -1.5], [-BEAM_X, -1.26], [-BEAM_X, 1.26], [-6.75, 1.5], [6.75, 1.5], [BEAM_X, 1.26]];
  m.prism(l.frame, r, STEEL_SOLE, Y_BEAM);
  m.cap("underframe", r, STEEL_SOLE, false);
}

// --- the face -----------------------------------------------------------------------------

const LAMP_Y = 1.87;
/**
 * The lamp moulding's outline, the +z half from the top middle round to the bottom: where it leaves
 * the skin [z, y] and its front's edge [z, y]. It stands 2 cm higher over the lamp pairs and runs
 * out toward the corner outside them.
 */
const POD: ReadonlyArray<readonly [number, number, number, number]> = [
  [0, 2.06, 0, 1.98], [0.3, 2.06, 0.3, 1.98], [0.54, 2.075, 0.54, 1.995], [0.82, 2.085, 0.8, 1.995], [1.06, 2.065, 0.9, 1.975], [1.22, 1.99, 0.955, 1.93],
  [1.29, 1.875, 0.972, 1.87], [1.22, 1.775, 0.955, 1.81], [1.06, 1.715, 0.9, 1.765], [0.82, 1.7, 0.8, 1.745], [0.54, 1.705, 0.54, 1.745], [0.3, 1.715, 0.3, 1.755], [0, 1.715, 0, 1.755],
];
/** The moulding's front, almost straight across: 0.11 m off the nose in the middle, 0.24 m at its ends. */
const podX = (z: number): number => 7.635 - 0.06 * (z / 0.97) * (z / 0.97);

function lampMoulding(m: MeshBuilder, e: number, mat: string): void {
  const inner: Vec3 = [e * 7.0, LAMP_Y, 0];
  const quad = (a: Vec3, b: Vec3, c: Vec3, d: Vec3): void => {
    const u: Vec3 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], v: Vec3 = [d[0] - b[0], d[1] - b[1], d[2] - b[2]];
    const n: Vec3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const k = n[0] * (a[0] - inner[0]) + n[1] * (a[1] - inner[1]) + n[2] * (a[2] - inner[2]) < 0 ? -1 : 1;
    m.facets(mat, [a, b, c, a, c, d], [n[0] * k, n[1] * k, n[2] * k]);
  };
  for (const s of [-1, 1]) {
    // from the skin out and over the rounded shoulder to the front
    const rings = POD.map(([zo, yo, zi, yi]): Vec3[] => {
      const x0 = noseX(WALL, zo, yo) - 0.02, x1 = podX(zi);
      const mix = (t: number, u: number): Vec3 => [e * (x0 + (x1 - x0) * u), yo + (yi - yo) * t, s * (zo + (zi - zo) * t)];
      return [mix(0, 0), mix(0.4, 0.6), mix(0.75, 0.9), mix(1, 1)];
    });
    for (let i = 0; i + 1 < rings.length; i++)
      for (let k = 0; k < 3; k++) quad(rings[i]![k]!, rings[i + 1]![k]!, rings[i + 1]![k + 1]!, rings[i]![k + 1]!);
    const last = rings.length - 1;
    for (let i = 0; i < last / 2; i++) quad(rings[i]![3]!, rings[i + 1]![3]!, rings[last - i - 1]![3]!, rings[last - i]![3]!);
  }
}

function face(m: MeshBuilder, e: number, l: Cd230Livery): void {
  const sk = WALL;
  m.scope("windscreen", () => {
    for (const s of [-1, 1])
      m.scope(s > 0 ? "right pane" : "left pane", () => {
        m.scope("frame", () => nosePanel(m, sk, "screenFrame", e, mirrored(roundRect(0.1, 1.32, 2.56, 3.335, 0.09, 2), s), -0.015, 0.025));
        m.scope("rubber", () => nosePanel(m, sk, "rubber", e, mirrored(roundRect(0.175, 1.235, 2.655, 3.255, 0.05, 2), s), 0, 0.031, { walls: false }));
        m.scope("glass", () => nosePanel(m, sk, "glass", e, mirrored(roundRect(0.195, 1.215, 2.675, 3.235, 0.04, 2), s), 0, 0.037, { walls: false }));
        m.scope("wiper", () => {
          const at = (u: number, y: number, d: number): Vec3 => onNose(sk, e, s * u, y, d).p;
          m.rod("rubber", at(0.62, 3.29, 0.06), at(0.78, 2.98, 0.07), 0.014, 4, false);
          m.rod("rubber", at(0.7, 3.12, 0.06), at(0.94, 2.82, 0.06), 0.012, 4, false);
        });
        // the slotted strip beside the frame
        m.scope("vent strip", () => {
          nosePanel(m, sk, "ventStrip", e, mirrored(roundRect(1.36, 1.47, 2.55, 3.335, 0.05, 1), s), -0.01, 0.016);
          for (const y of [2.68, 3.12]) nosePanel(m, sk, "slat", e, mirrored([[1.385, y], [1.445, y], [1.445, y + 0.13], [1.385, y + 0.13]], s), 0, 0.022, { walls: false });
        });
      });
  });
  m.scope("lamp moulding", () => lampMoulding(m, e, bandAt(l.face, 1.95)[2]));
  m.scope("lamps", () => {
    for (const s of [-1, 1])
      m.scope(s > 0 ? "right" : "left", () => {
        for (const z of [0.54, 0.8]) {
          const x = podX(z), ring = ngon(12, 0.112, 0, s * z, LAMP_Y), lens = ngon(12, 0.088, 0, s * z, LAMP_Y);
          m.sweep("rim", "x", ring, e * (x - 0.03), ring, e * (x + 0.02));
          m.sweep("lampHead", "x", lens, e * (x + 0.005), lens, e * (x + 0.027));
        }
      });
  });
  // the two multiple-unit sockets lying between the pairs; the blue 236 wears the emblem there
  if (!l.frontEmblem) m.scope("sockets", () => {
    for (const s of [-1, 1]) {
      const x = podX(0.21), along = (a: number, b: number): [number, number] => [Math.min(e * a, e * b), Math.max(e * a, e * b)];
      const h = along(x - 0.01, x + 0.008), c = along(x - 0.005, x + 0.035);
      block(m, "louvre", h[0], h[1], 1.895, 1.955, ...side(s, 0.075, 0.345));
      block(m, bandAt(l.face, LAMP_Y)[2], c[0], c[1], 1.925, 1.94, ...side(s, 0.1, 0.32));
      const q = ngon(8, 0.05, Math.PI / 8, e * (x + 0.02), 1.862), end = ngon(8, 0.025, Math.PI / 8, e * (x + 0.02), 1.862);
      const [z0, z1] = side(s, 0.12, 0.3), mat = bandAt(l.face, LAMP_Y)[2];
      m.sweep(mat, "z", end, z0 - 0.03, q, z0);
      m.sweep(mat, "z", q, z0, q, z1, false);
      m.sweep(mat, "z", q, z1, end, z1 + 0.03);
    }
  });
  m.scope("handrail", () => {
    const n = 8;
    for (let i = 0; i < n; i++) {
      const a = -1.24 + (2.48 * i) / n, b = -1.24 + (2.48 * (i + 1)) / n;
      m.rod("handrail", onNose(sk, e, a, 2.36, 0.06).p, onNose(sk, e, b, 2.36, 0.06).p, 0.018, 5, false);
    }
    for (const s of [-1.23, 0, 1.23]) m.rod("handrail", onNose(sk, e, s, 2.36, -0.01).p, onNose(sk, e, s, 2.36, 0.075).p, 0.018, 5);
  });
  m.scope("lamp irons", () => {
    for (const s of [-1, 1]) m.rod("lampIron", [e * 7.57, Y_BEAM - 0.02, s * 1.2], [e * 7.57, 1.98, s * 1.2], 0.018, 5);
  });
  m.scope("number plate", () => {
    m.scope("housing", () => nosePanel(m, sk, "white", e, [[-0.41, 1.45], [0.41, 1.45], [0.41, 1.66], [-0.41, 1.66]], -0.02, 0.025));
    nosePanel(m, sk, "plate", e, [[-0.394, 1.466], [0.394, 1.466], [0.394, 1.644], [-0.394, 1.644]], 0, 0.029, { walls: false });
    const w = letteringWidth(l.number, 0.068, 0.018);
    m.facets("white", lettering(l.number, e > 0 ? -w / 2 : w / 2, 1.485, 0.14, 0.068, 0.018, e < 0).map(([u, v]) => onNose(sk, e, -u, v, 0.035).p), [e, 0, 0]);
  });
  if (l.frontEmblem) m.scope("emblem", () => {
    const us = emblem(0, 0, 0.2, false).map(([u]) => u);
    const w = Math.max(...us) - Math.min(...us);
    m.facets(l.frontEmblem!, emblem(e > 0 ? -w / 2 : w / 2, 1.77, 0.2, e < 0).map(([u, v]) => [e * (podX(u) + 0.007), v, -u] as Vec3), [e, 0, 0]);
  });
  m.scope("headlight", () => headlight(m, e));
}

/** The headlight's hump on the roof's front edge, with the two small round grilles beside the lens. */
function headlight(m: MeshBuilder, e: number): void {
  const x = 7.47;
  const right: Array<[number, number]> = [[0.48, 3.42], [0.41, 3.6], [0.31, 3.78], [0.21, 3.9], [0.11, 3.965], [0, 3.985]];
  const front: Ring = [...right, [-0.11, 3.965], [-0.21, 3.9], [-0.31, 3.78], [-0.41, 3.6], [-0.48, 3.42]];
  const back: Ring = front.map(([z, y]): [number, number] => [z * 1.35, 3.42 + (y - 3.42) * 0.93]);
  m.scope("housing", () => m.sweep("roof", "x", back, e * 6.5, front, e * x));
  m.scope("lens", () => {
    const disc = (mat: string, r: number, z: number, y: number, d: number): void => {
      const q = ngon(14, r, 0, z, y);
      m.sweep(mat, "x", q, e * (x + d - 0.018), q, e * (x + d));
    };
    disc("rubber", 0.225, 0, 3.725, 0.02);
    disc("headlamp", 0.195, 0, 3.725, 0.03);
    for (const s of [-1, 1]) disc("louvre", 0.085, s * 0.3, 3.53, 0.015);
  });
}

/** The plough: a low plate on hangers, cut out for the coupling. */
function plough(m: MeshBuilder, e: number, l: Cd230Livery): void {
  const along = (x0: number, x1: number): [number, number] => (e > 0 ? [x0, x1] : [-x1, -x0]);
  const f = along(7.55, 7.6), h = along(7.5, 7.55);
  for (const s of [-1, 1]) {
    block(m, l.plough, f[0], f[1], 0.34, 0.6, ...side(s, 0.3, 1.22));
    block(m, "underframe", h[0], h[1], 0.4, STEEL_SOLE + 0.02, ...side(s, 0.42, 0.52));
    block(m, "underframe", h[0], h[1], 0.4, STEEL_SOLE + 0.02, ...side(s, 1.02, 1.12));
    // the plate's end turned back toward the wheels
    const q: Ring = e > 0 ? [[7.55, s * 1.22], [7.25, s * 1.3], [7.25, s * 1.26], [7.55, s * 1.17]] : [[-7.55, s * 1.22], [-7.25, s * 1.3], [-7.25, s * 1.26], [-7.55, s * 1.17]];
    m.prism(l.plough, e * s > 0 ? [q[3]!, q[2]!, q[1]!, q[0]!] : q, 0.2, 0.6);
    m.cap(l.plough, e * s > 0 ? [q[3]!, q[2]!, q[1]!, q[0]!] : q, 0.2, false);
  }
  // the blue engines' plough is in two halves, the others' joined at its foot
  if (l.ploughEdge) for (const s of [-1, 1]) block(m, l.ploughEdge, f[0], f[1], 0.2, 0.34, ...side(s, 0.3, 1.22));
  else block(m, l.plough, f[0], f[1], 0.2, 0.34, -1.22, 1.22);
}

// --- the sides ----------------------------------------------------------------------------

// three pairs of windows
export const STEEL_WINDOWS: ReadonlyArray<readonly [number, number]> = [[-3.97, -3.02], [-2.78, -1.82], [-1.07, -0.12], [0.12, 1.07], [1.82, 2.78], [3.02, 3.97]];
export const STEEL_GRILLE = { x: 5.17, y0: 2.14, y1: 2.88 } as const;
const DOOR = [5.83, 6.55] as const;

function cut(x0: number, x1: number, y0: number, y1: number, r: number): Ring {
  return [[x0 + r, y0], [x1 - r, y0], [x1, y0 + r], [x1, y1 - r], [x1 - r, y1], [x0 + r, y1], [x0, y1 - r], [x0, y0 + r]];
}

function sides(m: MeshBuilder, l: Cd230Livery): void {
  const sk = WALL;
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right side" : "left side", () => {
      m.scope("grille", () => {
        // the louvres stand in a frame flanged off the wall
        const g = STEEL_GRILLE;
        m.scope("housing", () => sidePanel(m, sk, bandAt(l.side, 2.7)[2], s, rect(-g.x - 0.07, g.y0 - 0.05, g.x + 0.07, g.y1 + 0.08), 0.03, 0.05));
        louvres(m, sk, s, g.x, g.y0, g.y1, 0.036);
      });
      m.scope("windows", () => {
        for (const [i, w] of STEEL_WINDOWS.entries())
          m.scope(`window ${i + 1}`, () => {
            sidePanel(m, sk, "rubber", s, cut(w[0], w[1], 3.005, 3.33, 0.07), 0.012);
            m.scope("glass", () => sideDecal(m, sk, "glass", s, [cut(w[0] + 0.03, w[1] - 0.03, 3.035, 3.3, 0.055)], 0.018));
          });
      });
      m.scope("number plate", () => sidePlate(m, sk, l, s, 0, 1.76));
      m.scope("joints", () => {
        // the seam under the doors, and the joints of the cabs
        sideDecal(m, sk, "rubber", s, [rect(-6.7, 1.462, 6.7, 1.474)], 0.004);
        for (const e of [-1, 1]) for (const [a, b] of [[0.94, 1.68], [1.64, 3.34]] as const) {
          const out = a < 1 ? 0.02 : 0.03;
          m.rod("handrail", [e * 5.77, a, sideZ(sk, s, a, out)], [e * 5.77, b, sideZ(sk, s, b, out)], 0.02, 6);
        }
      });
      if (l.sideEmblem) m.scope("emblem", () => {
        const pts = emblem(s > 0 ? -4.3 : 4.3, 1.58, 0.4, s < 0);
        const qs: Ring[] = [];
        for (let i = 0; i + 2 < pts.length; i += 3) qs.push([pts[i]!, pts[i + 1]!, pts[i + 2]!]);
        sideDecal(m, sk, "logo", s, qs, 0.006);
      });
      for (const e of [-1, 1])
        m.scope(e > 0 ? "front cab" : "rear cab", () => {
          const d0 = Math.min(e * DOOR[0], e * DOOR[1]), d1 = Math.max(e * DOOR[0], e * DOOR[1]);
          m.scope("door", () => {
            sideDecal(m, sk, "rubber", s, [rect(d0, 1.66, d1, 1.685), rect(d0, 1.685, d0 + 0.025, 3.35), rect(d1 - 0.025, 1.685, d1, 3.35)], 0.005);
            const w0 = Math.min(e * 5.95, e * 6.4), w1 = Math.max(e * 5.95, e * 6.4);
            sidePanel(m, sk, "rubber", s, cut(w0, w1, 2.5, 3.26, 0.06), 0.012);
            m.scope("glass", () => sideDecal(m, sk, "glass", s, [cut(w0 + 0.03, w1 - 0.03, 2.53, 3.23, 0.05)], 0.018));
            m.scope("handle", () => sidePanel(m, sk, "louvre", s, rect(e * 6.4 - 0.05, 2.2, e * 6.4 + 0.05, 2.36), 0.014));
          });
          m.scope("handrails", () => {
            m.rod("handrail", [e * 6.63, 1.7, sideZ(sk, s, 1.7, 0.03)], [e * 6.63, 3.15, sideZ(sk, s, 3.15, 0.03)], 0.019, 6);
            for (const y of [1.72, 3.13]) block(m, "handrail", e * 6.63 - 0.014, e * 6.63 + 0.014, y - 0.014, y + 0.014, ...side(s, Math.abs(sideZ(sk, s, y, -0.02)), Math.abs(sideZ(sk, s, y, 0.03))));
          });
          m.scope("steps", () => soleSteps(m, sk, s, e));
        });
    });
}

// --- the roof -----------------------------------------------------------------------------

function roof(m: MeshBuilder, pantographs: () => void): void {
  pantographs();
  // two long ducts along the crown carry the pantographs and the gear
  m.scope("roof ducts", () => {
    for (const s of [-1, 1]) {
      block(m, "roofDuct", -5.3, 5.3, 3.78, 4.05, ...side(s, 0.74, 1.02));
      block(m, "louvre", -5.28, 5.28, 3.94, 3.97, ...side(s, 1.0, 1.035));
    }
  });
  switchgear(m, -0.3, STEEL_ROOF);
  m.scope("aerials", () => { for (const e of [-1, 1]) m.rod("aerial", [e * 6.7, 3.8, e * 0.4], [e * 6.7, 4.2, e * 0.4], 0.035, 6); });
}

/** The body with its roof gear; `pantographs` draws the collectors among it. */
export function steelBody(m: MeshBuilder, l: Cd230Livery, pantographs: () => void): void {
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
  m.scope("roof equipment", () => roof(m, pantographs));
}
