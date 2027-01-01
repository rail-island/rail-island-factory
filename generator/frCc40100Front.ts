// The two ends of the SNCF CC 40100 (frCc40100.ts), the first "nez casse", its skin drawn by frNezCasse.ts with
// this engine's numbers. Measured through six cameras fitted together (assets/sncf-cc40100/SOURCES.md: 40110 from
// the right, from the left and its bogie, 40101 ahead and abeam, 40109), held to 22.03 m over the buffers and
// the 2.96 m body; the same points agree within 2 to 5 cm from one photograph to the next:
//
// - the face leans out 0.22 m from its foot (1.46 m) to the crease at 2.4 m; over it the bonnet falls back at
//   about 50 degrees to the belt at 2.73 m, as wide as the body all the way, its edge running up the wall;
// - in plan the face is a wedge (0.2 m back per metre off the middle), the cab front a sharper one (0.23);
// - the panes lean out 0.2 m over their 0.6 m, from 0.15 m off the middle to the cab's corner at 1.23 m,
//   under a deep rounded visor; a ledge runs under them round the cab;
// - the red field keeps its width (1.06 m each way) down the leaning face: it only looks like a trapezoid;
// - a big headlight (0.89 m off the middle, 1.73 m up) and a red lamp (0.61 m, 1.69 m) in red barrels;
// - under the foot a flat grey headstock with two square buffer boxes and the red panel between them.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { boss } from "./cd130Body.ts";
import { rect, roundRect, surfaceDecal, surfacePanel, type Place } from "./czElectricKit.ts";
import { letters, wordWidth, type LetterStyle } from "./letters.ts";
import { faceAt } from "./smallDieselKit.ts";
import { block, side } from "./vehicleParts.ts";
import { bentRod } from "./atObb1142Body.ts";
import { cabX, nosePaint, onCab, onNose, type NezCasse } from "./frNezCasse.ts";

export const W = 1.48;
/** The face's foot, the crease, the belt where the bonnet meets the cab front, the cab's head under the visor. */
export const FOOT = 1.46, CREASE = 2.4, BELT = 2.73, HEAD_Y = 3.43;
export const NEZ: NezCasse = {
  wall: W, wallEnd: 9.72,
  nose: [[FOOT, 10.32, W, 0.15], [CREASE, 10.54, W, 0.15], [2.465, 10.515, W, 0.15], [2.715, 10.31, W, 0.19]],
  noseRake: 0.2,
  cab: [[FOOT, 9.99], [BELT, 10.285], [HEAD_Y, 10.515]],
  cabRake: 0.233, cabEdge: 1.26, shelf: BELT,
  cabCorner: [[0, 0], [0.4, 0.05], [0.75, 0.25], [1, 1]],
};
/** The panes: from the pillar to the corner, their foot and head. */
export const SCREEN = { z: [0.15, 1.235], y: [2.82, 3.41] } as const;
/** The red field: half its width, its head. */
export const FIELD = { z: 1.06, y: 2.29 } as const;
/** The lamps' centres [z, y] and rims' radii, and the plane their glasses lie in. */
interface Lamp { z: number; y: number; r: number }
export const HEAD: Lamp = { z: 0.894, y: 1.732, r: 0.155 }, TAIL: Lamp = { z: 0.606, y: 1.687, r: 0.118 };
const LAMP_X = 10.33;
/** The headstock's face, its foot and head; the buffers' heads. */
export const BEAM = 10.42, BEAM_Y = 0.9, BUFFERS = 11.015;
const BUFFER = { z: 1.03, y: 1.05 } as const;

/** A half outline (z >= 0) on both halves of a place that turns at the middle, d0 to d1 off it. */
function halves(m: MeshBuilder, mat: string, at: Place, n: Vec3, poly: Ring, d0: number, d1: number): void {
  for (const s of [-1, 1]) surfacePanel(m, mat, at, n, s > 0 ? poly : poly.map(([z, y]): [number, number] => [-z, y]).reverse(), d0, d1);
}

/** The convex outline round an end's two lamps on side s, anticlockwise. */
function barrel(s: number, grow: number): Ring {
  const [a, b] = [{ u: HEAD.z, v: HEAD.y, r: HEAD.r + grow }, { u: TAIL.z, v: TAIL.y, r: TAIL.r + grow }];
  const d = Math.hypot(a.u - b.u, a.v - b.v), base = Math.atan2(a.v - b.v, a.u - b.u), open = Math.acos((b.r - a.r) / d);
  const out: Ring = [];
  for (let i = 0; i <= 6; i++) { const t = base - open + (2 * open * i) / 6; out.push([a.u + a.r * Math.cos(t), a.v + a.r * Math.sin(t)]); }
  for (let i = 0; i <= 5; i++) { const t = base + open + ((2 * Math.PI - 2 * open) * i) / 5; out.push([b.u + b.r * Math.cos(t), b.v + b.r * Math.sin(t)]); }
  return s > 0 ? out : out.map(([u, v]): [number, number] => [-u, v]).reverse();
}

function lamps(m: MeshBuilder, e: number): void {
  const n: Vec3 = [e, 0, 0];
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right pair" : "left pair", () => {
      m.scope("barrels", () => m.sweep("red", "x", barrel(s, 0.05), e * 10.0, barrel(s, 0.006), e * (LAMP_X - 0.05)));
      for (const l of [HEAD, TAIL])
        m.scope(l.r > 0.14 ? "headlight" : "tail lamp", () => {
          const big = l.r > 0.14, N = big ? 14 : 12, turn = Math.PI / N, at = faceAt(e, LAMP_X), z = s * l.z;
          m.scope("rim", () => boss(m, "chrome", "x", ngon(N, l.r, turn, z, l.y), e * (LAMP_X - 0.055), e * LAMP_X));
          surfaceDecal(m, "lampRim", at, n, [ngon(N, l.r * 0.84, turn, z, l.y)], 0.003);
          surfaceDecal(m, big ? "lampHead" : "lampRed", at, n, [ngon(N, l.r * 0.77, turn, z, l.y)], 0.007);
          if (big) surfaceDecal(m, "reflector", at, n, [ngon(8, l.r * 0.36, 0, z, l.y)], 0.011);
        });
    });
  m.scope("roof headlight", () => {
    // a barrel on a square foot standing on the visor, its back falling to the roof
    const sec = (x: number, w: number, top: number): Vec3[] => {
      const r = w, q: Array<[number, number]> = [[w, 3.5]];
      for (let i = 0; i <= 6; i++) { const t = (Math.PI * i) / 6; q.push([r * Math.cos(t), top - r + r * Math.sin(t)]); }
      q.push([-w, 3.5]);
      return q.map(([z, y]): Vec3 => [e * x, y, z]);
    };
    const secs = [sec(9.62, 0.1, 3.9), sec(10.0, 0.2, 3.95), sec(10.63, 0.215, 3.965)];
    for (let i = 1; i < secs.length; i++) {
      const [a, b] = [secs[i - 1]!, secs[i]!];
      for (let k = 1; k < a.length; k++) {
        const t = (Math.PI * (k - 1.5)) / 6, o: Vec3 = k === 1 ? [0, 0, 1] : k === a.length - 1 ? [0, 0, -1] : [-e * 0.05, Math.sin(t), Math.cos(t)];
        m.facets("roof", [a[k - 1]!, b[k - 1]!, b[k]!, a[k - 1]!, b[k]!, a[k]!], o);
      }
    }
    const front = secs[secs.length - 1]!;
    m.facets("roof", front.slice(2).flatMap((q, i) => [front[0]!, front[i + 1]!, q]), n);
    m.facets("roof", [front[0]!, front[front.length - 1]!, sec(10.4, 0.215, 3.965)[0]!, front[front.length - 1]!, sec(10.4, 0.215, 3.965)[0]!, sec(10.4, 0.215, 3.965)[8]!], [0, -1, 0]);
    const at = faceAt(e, 10.67), y = 3.752;
    boss(m, "chrome", "x", ngon(16, 0.18, Math.PI / 16, 0, y), e * 10.63, e * 10.67);
    surfaceDecal(m, "lampRim", at, n, [ngon(16, 0.15, Math.PI / 16, 0, y)], 0.003);
    surfaceDecal(m, "lampHead", at, n, [ngon(16, 0.138, Math.PI / 16, 0, y)], 0.007);
    surfaceDecal(m, "reflector", at, n, [ngon(8, 0.06, 0, 0, y)], 0.011);
  });
}

function screens(m: MeshBuilder, e: number): void {
  const at = onCab(NEZ, e), n: Vec3 = [e, 0, 0], { z: [z0, z1], y: [y0, y1] } = SCREEN, r = -e;
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right pane" : "left pane", () => {
      const ring = (k: number): Ring => { const [a, b] = side(s, z0 + k, z1 - k); return rect(a, y0 + k, b, y1 - k); };
      m.scope("frame", () => surfacePanel(m, "rubber", at, n, ring(0), -0.005, 0.02));
      m.scope("glass", () => surfacePanel(m, "glass", at, n, ring(0.045), 0.005, 0.026));
      // the hinged strip along the pillar with its lugs, the blind's rail under the visor
      m.scope("hinge", () => {
        const [a, b] = side(s, z0 - 0.022, z0 + 0.026);
        surfacePanel(m, "socket", at, n, rect(a, y0 + 0.02, b, y1 - 0.01), 0, 0.036);
        for (const y of [2.95, 3.28]) { const [c, d] = side(s, z0 - 0.055, z0 - 0.015); surfacePanel(m, "socket", at, n, rect(c, y - 0.014, d, y + 0.014), 0, 0.028); }
        const [c, d] = side(s, z0 + 0.07, z0 + 0.5);
        surfacePanel(m, "socket", at, n, rect(c, y1 - 0.055, d, y1 - 0.01), 0.02, 0.045);
      });
      m.scope("wiper", () => {
        // hung from the visor over the pane's middle, both parked to the reader's right (40110, 40101)
        const z = s * 0.7 + r * 0.02, u = s * 0.7 + r * 0.34;
        m.rod("wiper", at(z, 3.41, 0.07), at((z + u) / 2, 3.17, 0.055), 0.013, 4);
        m.rod("wiper", at((z + u) / 2 - r * 0.02, 3.2, 0.045), at(u, 2.97, 0.042), 0.011, 4);
      });
    });
}

/** The plan of the cab front at height y on the +z half, from the middle round the corner to the wall. */
const cabPlan = (y: number): Array<[number, number]> => [0, 0.6, NEZ.cabEdge, 1.35, 1.43, W].map((z): [number, number] => [cabX(NEZ, y, z), z]);

/** A moulding along a half plan (x, z), `out` off it, on both halves at end e. */
function moulding(m: MeshBuilder, mat: string, e: number, plan: ReadonlyArray<readonly [number, number]>, y0: number, y1: number, out: number): void {
  const off = plan.map(([x, z], i): [number, number] => {
    const a = plan[Math.max(0, i - 1)]!, b = plan[Math.min(plan.length - 1, i + 1)]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [x + ((b[1] - a[1]) / l) * out, i === 0 ? 0 : z + ((a[0] - b[0]) / l) * out];
  });
  for (const s of [-1, 1])
    for (let i = 1; i < plan.length; i++) {
      const v = (q: readonly [number, number], y: number): Vec3 => [e * q[0], y, s * q[1]];
      const [a, b, c, d] = [plan[i - 1]!, plan[i]!, off[i]!, off[i - 1]!];
      m.facets(mat, [v(d, y0), v(c, y0), v(c, y1), v(d, y0), v(c, y1), v(d, y1)], [e * (c[1] - d[1]), 0, s * (d[0] - c[0])]);
      m.facets(mat, [v(a, y1 + out * 0.3), v(b, y1 + out * 0.3), v(c, y1), v(a, y1 + out * 0.3), v(c, y1), v(d, y1)], [0, 1, 0]);
      m.facets("seam", [v(a, y0), v(b, y0), v(c, y0), v(a, y0), v(c, y0), v(d, y0)], [0, -1, 0]);
    }
}

function ledge(m: MeshBuilder, e: number): void {
  // the belt's moulding round the cab and the rail over it, bent down by the nose's corner (40101 abeam)
  m.scope("belt", () => moulding(m, "body", e, cabPlan(BELT + 0.03), 2.725, 2.785, 0.045));
  m.scope("rail", () => {
    const x = (z: number): number => cabX(NEZ, 2.8, z) + 0.085;
    bentRod(m, "body", [[e * x(1.26), 2.795, -1.3], [e * x(0), 2.795, 0], [e * x(1.26), 2.795, 1.3]], 0.017, 4);
    for (const s of [-1, 1]) bentRod(m, "body", [[e * 10.16, 2.62, s * 1.515], [e * 10.02, 2.765, s * 1.53], [e * 9.38, 2.775, s * 1.53], [e * 9.34, 2.775, s * W]], 0.016, 4);
  });
}

const DIGITS: LetterStyle = { weight: 0.16, width: 0.74, gap: 0.2 };

function emblem(m: MeshBuilder, e: number, number: string): void {
  const at = onNose(NEZ, e), n: Vec3 = [e, 0, 0];
  const word = (text: string, v: number, h: number, style: LetterStyle): Ring[] => {
    const w = wordWidth(text, h, style), t = letters(text, e > 0 ? w / 2 : -w / 2, v, h, e > 0, style), out: Ring[] = [];
    // broken on the middle line, where the plate is bent
    for (let i = 0; i + 2 < t.length; i += 3) out.push([t[i]!, t[i + 1]!, t[i + 2]!]);
    return out;
  };
  m.scope("field", () => {
    const { z, y } = FIELD, r = 0.07;
    const arc = (s: number): Ring => [0, 30, 60, 90].map((a): [number, number] => [s * (z - r + r * Math.cos((a * Math.PI) / 180)), y - r + r * Math.sin((a * Math.PI) / 180)]);
    nosePaint(m, "red", NEZ, e, [[[-z, FOOT + 0.012], [z, FOOT + 0.012], ...arc(1), ...arc(-1).reverse()]], 0.004);
    block(m, "red", ...side(e, 10.25, 10.42), FOOT - 0.03, 1.55, -0.1, 0.1);
  });
  m.scope("wings", () => {
    halves(m, "bright", at, n, [[0.1, 1.925], [0.955, 2.19], [0.965, 2.262], [0.1, 2.115]], 0.004, 0.03);
    halves(m, "wing", at, n, [[0.1, 1.965], [0.9, 2.208], [0.925, 2.238], [0.1, 2.09]], 0.02, 0.036);
  });
  m.scope("disc", () => {
    const cy = 2.025, half = (r: number): Ring => Array.from({ length: 7 }, (_, i): [number, number] => { const a = -Math.PI / 2 + (Math.PI * i) / 6; return [r * Math.cos(a) * (i % 6 ? 1 : 0), cy + r * Math.sin(a)]; });
    halves(m, "bright", at, n, half(0.168), 0.02, 0.055);
    for (const q of [half(0.13), half(0.13).map(([u, v]): [number, number] => [-u, v]).reverse()]) surfaceDecal(m, "wing", at, n, [q], 0.061);
    // the interlaced S, F and N
    for (const [ch, u, y, h] of [["S", -0.088, -0.08, 0.1], ["F", -0.042, -0.05, 0.15], ["N", 0.012, -0.075, 0.1]] as const)
      m.facets("bright", letters(ch, e > 0 ? -u : u, cy + y, h, e > 0, { weight: 0.18 }).map(([a, b]) => at(a, b, 0.068)), n);
  });
  m.scope("plate", () => {
    halves(m, "bright", at, n, [[0, 2.175], [0.345, 2.175], [0.36, 2.36], [0, 2.36]], 0.01, 0.07);
    halves(m, "plateField", at, n, [[0, 2.2], [0.318, 2.2], [0.33, 2.335], [0, 2.335]], 0.06, 0.075);
    m.facets("white", word(`CC-${number}`, 2.219, 0.097, DIGITS).flatMap((q) => q.map(([u, v]) => at(u, v, 0.081))), n);
  });
}

/** A prism from a plan of the +x end, (x, z) anticlockwise from above at z > 0, for end e. */
const planAt = (e: number, q: ReadonlyArray<readonly [number, number]>): Ring => { const r = q.map(([x, z]): [number, number] => [e * x, z]); return e > 0 ? r.reverse() : r; };

function headstock(m: MeshBuilder, e: number): void {
  const n: Vec3 = [e, 0, 0], X = (x: number): number => e * x;
  m.scope("beam", () => {
    const plan = (k: number): Ring => planAt(e, [[9.7, -1.49 + k], [10.3, -1.49 + k], [10.38, -1.465 + k], [BEAM - k, -1.37], [BEAM - k, 1.37], [10.38, 1.465 - k], [10.3, 1.49 - k], [9.7, 1.49 - k]]);
    m.cap("underframe", plan(0), BEAM_Y, false);
    m.loft("body", plan(0), BEAM_Y, plan(0), 1.39, false);
    m.loft("body", plan(0), 1.39, plan(0.05), FOOT + 0.006);
    surfaceDecal(m, "red", faceAt(e, BEAM), n, [rect(-0.7, 0.935, 0.7, 1.2)], 0.004);
    for (const s of [-1, 1]) { const [a, b] = side(s, 1.17, 1.32); surfaceDecal(m, "pocket", faceAt(e, BEAM), n, [rect(a, 1.26, b, 1.31)], 0.004); }
  });
  m.scope("step plates", () => {
    for (const s of [-1, 1]) {
      const q: Array<[number, number]> = [[10.24, 0.44], [10.7, 0.44], [10.8, 0.5], [10.82, 0.9], [10.76, 1.25], [10.55, 1.45], [10.2, 1.5]];
      const ring = planAt(e, s > 0 ? q : q.map(([x, z]): [number, number] => [x, -z]).reverse());
      m.prism("grate", ring, 1.478, 1.512);
      m.cap("grate", ring, 1.478, false);
      for (const z of [0.62, 1.2]) m.sweep("body", "z", [[X(10.4), 1.3], [X(10.62), 1.478], [X(10.4), 1.478]], s * z - 0.012, [[X(10.4), 1.3], [X(10.62), 1.478], [X(10.4), 1.478]], s * z + 0.012);
      // the board's holder standing on the plate, the round lantern socket by the nose's corner
      block(m, "body", ...side(e, 10.49, 10.52), 1.51, 1.68, ...side(s, 1.12, 1.17));
      block(m, "body", ...side(e, 10.47, 10.53), 1.66, 1.74, ...side(s, 1.08, 1.19));
      m.scope("socket", () => {
        const c = ngon(8, 0.1, Math.PI / 8, X(10.2), 1.6);
        m.sweep("body", "z", c, s * 1.13, c, s * 1.34);
        surfaceDecal(m, "socket", (x, y, d) => [x, y, s * (1.34 + d)], [0, 0, s], [ngon(8, 0.07, Math.PI / 8, X(10.2), 1.6)], 0.004);
      });
    }
  });
  m.scope("buffers", () => {
    for (const s of [-1, 1])
      m.scope(s > 0 ? "right" : "left", () => {
        const { z, y } = BUFFER;
        block(m, "body", ...side(e, BEAM - 0.01, 10.8), 0.915, 1.215, ...side(s, 0.7, 1.385));
        m.sweep("bufferCase", "x", ngon(8, 0.13, Math.PI / 8, s * z, y), X(10.79), ngon(8, 0.13, Math.PI / 8, s * z, y), X(10.96));
        // square toward the coupling, round toward the outside
        const head = (k: number): Ring => {
          const h = 0.21 - k, q: Ring = [[0.66 + k, y - h + 0.04], [0.7 + k, y - h], [1.2, y - h]];
          for (const a of [-60, -30, 0, 30, 60]) q.push([1.2 + (0.205 - k) * Math.cos((a * Math.PI) / 180), y + h * Math.sin((a * Math.PI) / 180)]);
          q.push([1.2, y + h], [0.7 + k, y + h], [0.66 + k, y + h - 0.04]);
          return s > 0 ? q : q.map(([u, v]): [number, number] => [-u, v]).reverse();
        };
        m.sweep("bufferHead", "x", head(0.015), X(10.95), head(0), X(BUFFERS - 0.004));
        surfaceDecal(m, "bufferWear", faceAt(e, BUFFERS), n, [roundRect(...side(s, 0.8, 1.27), y - 0.12, y + 0.12, 0.09)], 0);
      });
  });
  m.scope("coupling", () => {
    block(m, "coupling", ...side(e, BEAM, BEAM + 0.05), 0.95, 1.18, -0.16, 0.16);
    m.rod("bufferCase", [X(BEAM + 0.03), 1.07, 0], [X(BEAM + 0.32), 1.05, 0], 0.05, 5);
    m.rod("bufferCase", [X(BEAM + 0.3), 1.0, 0], [X(BEAM + 0.38), 1.17, 0], 0.045, 5);
    for (const z of [-0.08, 0.08]) m.rod("coupling", [X(BEAM + 0.24), 1.05, z], [X(BEAM + 0.27), 0.7, z], 0.026, 4);
    m.rod("bufferCase", [X(BEAM + 0.27), 0.74, -0.15], [X(BEAM + 0.27), 0.74, 0.15], 0.032, 5);
    for (const z of [-0.06, 0.06]) m.rod("coupling", [X(BEAM + 0.27), 0.74, z], [X(BEAM + 0.23), 0.42, z], 0.024, 4);
    m.rod("bufferCase", [X(BEAM + 0.23), 0.43, -0.09], [X(BEAM + 0.23), 0.43, 0.09], 0.032, 5);
  });
  m.scope("hoses", () => {
    for (const s of [-1, 1]) {
      // from the white cocks on the beam's head down to the couplings by the hook
      block(m, "white", ...side(e, BEAM, BEAM + 0.1), 1.24, 1.3, ...side(s, 0.2, 0.3));
      m.rod("cock", [X(BEAM + 0.05), 1.3, s * 0.25], [X(BEAM + 0.05), 1.4, s * 0.25], 0.018, 5);
      bentRod(m, "hose", ([[BEAM + 0.08, 1.27, 0.25], [BEAM + 0.2, 1.24, 0.28], [BEAM + 0.27, 1.05, 0.33], [BEAM + 0.25, 0.82, 0.3], [BEAM + 0.12, 0.76, 0.2]] as const).map(([x, y, z]): Vec3 => [X(x), y, s * z]), 0.03, 4);
      // the heating cable's big loop under the buffer on the reader's right
      if (s === -e) bentRod(m, "hose", ([[BEAM + 0.02, 1.12, 1.44], [BEAM + 0.06, 0.8, 1.46], [BEAM + 0.1, 0.48, 1.42], [BEAM + 0.13, 0.31, 1.28], [BEAM + 0.13, 0.31, 1.08], [BEAM + 0.1, 0.48, 0.95], [BEAM, 0.9, 0.9]] as const).map(([x, y, z]): Vec3 => [X(x), y, s * z]), 0.024, 5);
      block(m, "body", ...side(e, BEAM - 0.02, BEAM + 0.06), 1.02, 1.24, ...side(s, 1.39, 1.475));
    }
    // the long coupler's box and pipes hanging behind the headstock
    block(m, "underframe", ...side(e, 9.85, 10.15), 0.66, BEAM_Y + 0.01, -0.72, 0.72);
    block(m, "gear", ...side(e, 10.1, 10.36), 0.64, 0.88, -0.66, -0.3);
  });
}

/** What stands on the nose, the cab front and the headstock at end e. */
export function cc40100Front(m: MeshBuilder, e: number, number: string): void {
  m.scope("windscreen", () => screens(m, e));
  m.scope("ledge", () => ledge(m, e));
  m.scope("lamps", () => lamps(m, e));
  m.scope("emblem", () => emblem(m, e, number));
  m.scope("headstock", () => headstock(m, e));
}
