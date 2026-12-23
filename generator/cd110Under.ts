// What the Skoda centre-cab shunters (cd110.ts) stand on: the ribbed sill with
// the cab ladder cut into it, the lower deck before each hood with its rails,
// steps, buffers, brake hoses and split plough, the cross air reservoirs, the
// battery boxes, and the two bogies. The frame of reference: cd110Parts.ts.
//
// Photographed (m): sill 0.915..1.482 with ribs at 0.66, 2.31, 3.96 and 5.61
// from the middle; headstock at 6.62, 2.44 wide; end rail 2.34 high and 2.0
// wide; steps at 1.11, 0.77 and 0.49; plough 0.17..0.60. Bogie, side-on: axle
// boxes 1.15 long and 0.34 high round the axles, the bolster's box and its
// flat coil between them, swing links 0.6 either side, all standing 0.24 clear
// of the rail.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { emblem } from "./cd163.ts";
import { letters, wordWidth } from "./letters.ts";
import { rect, surfaceDecal, surfacePanel } from "./czElectricKit.ts";
import { BUFFERS, DECK, HEAD, HEAD_W, PIVOT, SILL, SILL_W, STEP_X, STEP_Y, TAPER, barU, barW, box, endPlace, pipe, plateDigits, pt, sideNormal, sidePlace, triRings } from "./cd110Parts.ts";
import type { Cd110Livery } from "./cd110.ts";

const RIBS = [0.66, 2.31, 3.96, 5.61];

/** The sill of one side, with the ladder to the cab door cut into it. */
function sill(m: MeshBuilder, s: number, l: Cd110Livery): void {
  const at = sidePlace(s, 1, SILL_W), n = sideNormal(s, 1);
  m.facets(l.frame, [at(-TAPER, SILL, 0), at(TAPER, SILL, 0), at(TAPER, DECK, 0), at(-TAPER, SILL, 0), at(TAPER, DECK, 0), at(-TAPER, DECK, 0)], n);
  m.scope("flanges", () => {
    box(m, s, l.frame, -TAPER, TAPER, DECK - 0.022, DECK + 0.004, SILL_W - 0.02, SILL_W + 0.026);
    box(m, s, l.frame, -TAPER, TAPER, SILL - 0.006, SILL + 0.022, SILL_W - 0.02, SILL_W + 0.024);
    surfaceDecal(m, l.frameSeam, at, n, [rect(-TAPER, 1.2, -0.72, 1.21), rect(-0.2, 1.2, TAPER, 1.21), rect(-TAPER, DECK - 0.034, TAPER, DECK - 0.024), rect(-TAPER, SILL + 0.024, TAPER, SILL + 0.032)], 0.003);
  });
  m.scope("ribs", () => {
    for (const r of RIBS) for (const k of [-1, 1]) {
      if (r < 1 && k < 0) continue;
      surfacePanel(m, l.frame, at, n, rect(k * r - 0.016, SILL + 0.02, k * r + 0.016, DECK - 0.02), -0.01, 0.022);
      surfaceDecal(m, l.frameSeam, at, n, [rect(k * r + 0.017, SILL + 0.034, k * r + 0.027, DECK - 0.036)], 0.004);
    }
  });
  m.scope("ladder", () => {
    for (const u of [-0.72, -0.24]) {
      surfacePanel(m, l.frame, at, n, rect(u - 0.018, SILL + 0.02, u + 0.018, DECK - 0.02), -0.01, 0.022);
      box(m, s, l.frame, u - 0.018, u + 0.018, 0.4, SILL - 0.004, 1.36, 1.44);
    }
    surfaceDecal(m, "slot", at, n, [rect(-0.7, 1.225, -0.26, 1.345)], 0.004);
    for (const y of [1.2, 0.79, 0.44]) box(m, s, l.tread, -0.7, -0.26, y, y + 0.024, y > 1 ? 1.44 : 1.24, 1.5);
  });
  if (l.frameMarks) m.scope(s > 0 ? "right markings" : "left markings", () => {
    // read from outside: the reader's right is +u on either side
    const mark = (mat: string, tris: ReadonlyArray<[number, number]>) => surfaceDecal(m, mat, at, n, triRings(tris), 0.006);
    const word = (text: string, u: number, v: number, h: number) => m.scope("wordmark", () => mark("logo", letters(text, u, v, h, false)));
    const h = 0.33;
    m.scope("emblem", () => mark("logo", emblem(-3.66, 1.0, h, false)));
    // the two words stand either side of the rib at 2.31
    const style = { width: 0.52, weight: 0.15, gap: 0.13 };
    for (const [text, u] of [["České", -2.35 - wordWidth("České", 0.135, style)], ["dráhy", -2.25]] as Array<[string, number]>)
      m.scope("wordmark", () => mark("logo", letters(text, u, 1.09, 0.135, false, style)));
    word(l.frameMarks!, 1.52, 1.0, 0.13);
  });
}

/** The end of the frame at s: the tapering side plates, the lower deck and everything the shunter meets. */
function frameEnd(m: MeshBuilder, s: number, l: Cd110Livery): void {
  const W1 = 1.27, n: Vec3 = [s, 0, 0], at = endPlace(s, HEAD);
  const quad = (mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, dir: Vec3) => m.facets(mat, [a, b, c, a, c, d], dir);
  m.scope("lower deck", () => {
    // [u, half width, top, bottom]
    const st: ReadonlyArray<readonly [number, number, number, number]> = [[TAPER, SILL_W, DECK, SILL], [STEP_X, W1, STEP_Y, SILL], [HEAD, HEAD_W, STEP_Y, SILL]];
    for (let i = 1; i < st.length; i++) {
      const a = st[i - 1]!, b = st[i]!;
      quad(l.deck, pt(s, a[0], a[2], -a[1]), pt(s, a[0], a[2], a[1]), pt(s, b[0], b[2], b[1]), pt(s, b[0], b[2], -b[1]), [0, 1, 0]);
      quad("underframe", pt(s, a[0], a[3], -a[1]), pt(s, a[0], a[3], a[1]), pt(s, b[0], b[3], b[1]), pt(s, b[0], b[3], -b[1]), [0, -1, 0]);
      for (const k of [1, -1]) quad(l.frame, pt(s, a[0], a[3], k * a[1]), pt(s, a[0], a[2], k * a[1]), pt(s, b[0], b[2], k * b[1]), pt(s, b[0], b[3], k * b[1]), [0, 0, s * k]);
    }
  });
  m.scope("headstock", () => {
    quad(l.frame, at(-HEAD_W, SILL, 0), at(HEAD_W, SILL, 0), at(HEAD_W, STEP_Y, 0), at(-HEAD_W, STEP_Y, 0), n);
    surfacePanel(m, l.frame, at, n, rect(-HEAD_W, STEP_Y - 0.03, HEAD_W, STEP_Y + 0.004), -0.01, 0.024);
    // the riveted plate round the drawhook and the deeper middle of the beam
    surfacePanel(m, l.frame, at, n, [[-0.62, SILL], [-0.36, 0.76], [0.36, 0.76], [0.62, SILL], [0.5, 1.3], [-0.5, 1.3]], -0.14, 0.014);
    surfaceDecal(m, "slot", at, n, [[[-0.24, 0.92], [0.24, 0.92], [0.24, 1.1], [0.16, 1.17], [-0.16, 1.17], [-0.24, 1.1]]], 0.017);
    const rivets: Ring[] = [];
    for (let i = 0; i < 8; i++) rivets.push(ngon(6, 0.016, 0, -0.42 + i * 0.12, 1.265));
    for (const w of [-0.44, 0.44]) for (const y of [0.97, 1.07, 1.17]) rivets.push(ngon(6, 0.016, 0, w, y));
    surfaceDecal(m, l.frameSeam, at, n, rivets, 0.018);
  });
  m.scope("buffers", () => {
    for (const k of [1, -1])
      m.scope(k * s > 0 ? "right" : "left", () => {
        const w = k * 0.875, y = 1.075;
        box(m, s, l.frame, HEAD - 0.01, HEAD + 0.034, y - 0.17, y + 0.17, w - 0.17, w + 0.17);
        barU(m, s, "underframe", 10, 0.135, w, y, HEAD + 0.03, HEAD + 0.34);
        barU(m, s, "steel", 8, 0.1, w, y, HEAD + 0.34, BUFFERS - 0.04);
        m.scope("head", () => {
          const face = endPlace(s, BUFFERS);
          const plate: Ring = [[w - 0.33, y - 0.13], [w - 0.28, y - 0.18], [w + 0.28, y - 0.18], [w + 0.33, y - 0.13], [w + 0.33, y + 0.13], [w + 0.28, y + 0.18], [w - 0.28, y + 0.18], [w - 0.33, y + 0.13]];
          const world = plate.map(([a, b]): [number, number] => [s * a, b]);
          m.sweep("buffer", "x", world, s * (BUFFERS - 0.04), world, s * (BUFFERS - 0.002));
          if (l.bufferRim) for (const [a0, a1, b0, b1] of [[-0.32, 0.32, 0.145, 0.172], [-0.32, 0.32, -0.172, -0.145], [-0.322, -0.292, -0.145, 0.145], [0.292, 0.322, -0.145, 0.145]] as const)
            surfaceDecal(m, "bufferRim", face, n, [rect(w + a0, y + b0, w + a1, y + b1)], 0);
          surfaceDecal(m, "bufferWear", face, n, [ngon(16, 0.125, 0, w, y)], 0);
        });
      });
  });
  m.scope("coupling", () => {
    box(m, s, "underframe", HEAD, HEAD + 0.24, 1.01, 1.11, -0.045, 0.045);
    pipe(m, s, "underframe", 0.045, [[HEAD + 0.22, 1.04, 0], [HEAD + 0.36, 1.03, 0], [HEAD + 0.39, 1.15, 0]], 6, true);
    for (const w of [-0.07, 0.07]) pipe(m, s, "underframe", 0.022, [[HEAD + 0.25, 1.05, w], [HEAD + 0.27, 0.66, w]], 5);
    box(m, s, "underframe", HEAD + 0.22, HEAD + 0.32, 0.62, 0.7, -0.11, 0.11);
    pipe(m, s, "underframe", 0.024, [[HEAD + 0.27, 0.64, 0], [HEAD + 0.27, 0.36, 0], [HEAD + 0.22, 0.34, 0]], 5, true);
  });
  m.scope("hoses", () => {
    const hoses: ReadonlyArray<readonly [number, string]> = [[0.42, "cockRed"], [-0.42, "cockRed"], [-0.58, "cockYellow"]];
    for (const [w, cock] of hoses) {
      const q: Vec3[] = [[HEAD + 0.08, 1.14, w], [HEAD + 0.17, 0.93, w * 1.07], [HEAD + 0.15, 0.62, w * 1.18], [HEAD + 0.1, 0.47, w * 1.0]];
      pipe(m, s, "rubber", 0.027, q, 5, true);
      pipe(m, s, cock, 0.034, [[HEAD + 0.02, 1.16, w], [HEAD + 0.1, 1.13, w]], 5);
      pipe(m, s, cock, 0.012, [[HEAD + 0.07, 1.15, w], [HEAD + 0.08, 1.26, w + 0.03]], 4);
      pipe(m, s, cock, 0.036, [[HEAD + 0.1, 0.5, w * 1.03], [HEAD + 0.09, 0.41, w * 0.93]], 5);
    }
    // the long loop of the high-voltage cable on the reader's right
    pipe(m, s, "rubber", 0.026, [[HEAD + 0.05, 1.42, -1.13], [HEAD + 0.07, 0.9, -1.15], [HEAD + 0.08, 0.62, -1.08], [HEAD + 0.08, 0.5, -0.95], [HEAD + 0.08, 0.6, -0.8], [HEAD + 0.06, 0.9, -0.74]], 5, true);
    box(m, s, "underframe", HEAD + 0.025, HEAD + 0.12, 1.3, 1.52, -1.2, -1.07);
  });
  m.scope("plough", () => {
    for (const k of [1, -1]) {
      const q = (r: Ring): Ring => r.map(([a, b]): [number, number] => [k * a, b]);
      const wing = q([[0.24, 0.3], [0.24, 0.6], [1.12, 0.6], [1.18, 0.55], [1.18, 0.31], [1.06, 0.18], [0.24, 0.18]]);
      surfacePanel(m, "beam", at, n, wing, -0.04, 0);
      surfaceDecal(m, "underframe", at, [-s, 0, 0], [wing], -0.04);
      if (l.ploughEdge) surfaceDecal(m, "ploughEdge", at, n, [q([[0.24, 0.18], [1.06, 0.18], [1.12, 0.245], [1.12, 0.33], [0.24, 0.33]])], 0.004);
      box(m, s, "underframe", HEAD - 0.32, HEAD - 0.045, 0.3, SILL + 0.005, k > 0 ? 0.66 : -0.74, k > 0 ? 0.74 : -0.66);
    }
    if (l.ploughStrip) box(m, s, "beam", HEAD - 0.04, HEAD - 0.002, 0.18, 0.28, -0.239, 0.239);
  });
  m.scope("railings", () => {
    const U = HEAD - 0.05, r = 0.018, mat = l.rail;
    const top: Vec3[] = [[U, STEP_Y - 0.12, 1.0], [U, 2.2, 1.0], [U, 2.29, 0.97], [U, 2.34, 0.88], [U, 2.34, -0.88], [U, 2.29, -0.97], [U, 2.2, -1.0], [U, STEP_Y - 0.12, -1.0]];
    m.scope("end rail", () => pipe(m, s, mat, r, top, 5));
    for (const y of l.midRails) m.scope("middle rail", () => pipe(m, s, mat, r * 0.9, [[U, y, 0.99], [U, y, -0.99]], 5));
    for (const k of [1, -1]) {
      m.scope("side rail", () => pipe(m, s, mat, r, [[U, 2.14, k * 1.0], [U - 0.02, 2.1, k * 1.06], [U - 0.05, 1.62, k * 1.24], [U - 0.05, 1.36, k * 1.22], [U - 0.05, STEP_Y - 0.02, k * 1.14]], 5));
      // the grab poles with their knobs at the hood's corners
      m.scope("grab pole", () => {
        pipe(m, s, l.pole, 0.018, [[6.04, 1.375, k * 1.2], [5.99, 2.19, k * 1.32]], 5);
        m.prism(l.pole, ngon(6, 0.032, 0, s * 5.99, s * k * 1.32), 2.17, 2.23);
        box(m, s, l.pole, 5.96, 6.12, 1.36, 1.385, k * 1.2 - 0.03, k * 1.2 + 0.03);
      });
    }
  });
  m.scope("number plate", () => {
    const p = l.endPlate, plate = endPlace(s, HEAD - 0.03);
    surfacePanel(m, "white", plate, n, rect(p.w - 0.46, p.y - 0.1, p.w + 0.46, p.y + 0.1), 0.005, 0.016);
    surfaceDecal(m, "frameDark", plate, [-s, 0, 0], [rect(p.w - 0.46, p.y - 0.1, p.w + 0.46, p.y + 0.1)], 0.005);
    surfacePanel(m, "plate", plate, n, rect(p.w - 0.445, p.y - 0.085, p.w + 0.445, p.y + 0.085), 0.01, 0.022);
    plateDigits(m, plate, n, p.text ?? l.number, p.w, p.y, 0.13, 0.8, 0.026, true);
  });
  m.scope("steps", () => {
    for (const k of [1, -1]) {
      const w0 = k > 0 ? 1.21 : -1.45, w1 = k > 0 ? 1.45 : -1.21;
      for (const y of [1.11, 0.77, 0.47]) {
        box(m, s, l.frame, 6.12, 6.54, y, y + 0.022, w0, w1);
        box(m, s, "stepEdge", 6.12, 6.54, y - 0.006, y + 0.028, k > 0 ? 1.45 : -1.468, k > 0 ? 1.468 : -1.45);
      }
      box(m, s, "underframe", 6.12, 6.54, 0.49, 1.2, k > 0 ? 1.2 : -1.22, k > 0 ? 1.22 : -1.2);
      // the cheeks: narrow at the top, stepped out below the first tread
      for (const u of [6.095, 6.54]) {
        const cheek: Vec3[] = [[u, 0.45, k * 1.2], [u, 0.45, k * 1.47], [u, 0.96, k * 1.47], [u, 1.2, k * 1.36], [u, 1.2, k * 1.2]].map(([a, b, c]): Vec3 => pt(s, a!, b!, c!));
        m.slab(l.frame, cheek, [s * 0.025, 0, 0]);
      }
    }
  });
  m.scope("reservoir", () => {
    barW(m, s, l.tank, 14, 0.25, 5.98, 0.56, -1.08, 1.08);
    for (const k of [1, -1]) {
      barW(m, s, l.tank, 14, 0.25, 5.98, 0.56, k * 1.08, k * 1.18, 0.14);
      box(m, s, "underframe", 5.95, 6.01, 0.8, SILL + 0.005, k > 0 ? 0.8 : -0.88, k > 0 ? 0.88 : -0.8);
    }
  });
}

/** The frame's underside between the bogies, with a battery box behind the ladder on each side. */
function middle(m: MeshBuilder, l: Cd110Livery): void {
  m.scope("floor", () => {
    m.facets("underframe", [[-TAPER, SILL, -SILL_W], [TAPER, SILL, -SILL_W], [TAPER, SILL, SILL_W], [-TAPER, SILL, -SILL_W], [TAPER, SILL, SILL_W], [-TAPER, SILL, SILL_W]], [0, -1, 0]);
    // the deck's edge outside the cabinets; the hoods, cabinets and cab cover the rest
    for (const k of [1, -1]) m.facets(l.deck, [[-TAPER, DECK, k * 0.9], [TAPER, DECK, k * 0.9], [TAPER, DECK, k * SILL_W], [-TAPER, DECK, k * 0.9], [TAPER, DECK, k * SILL_W], [-TAPER, DECK, k * SILL_W]], [0, 1, 0]);
  });
  m.scope("equipment", () => {
    m.sweep("underframe", "x", [[-0.9, 0.52], [0.9, 0.52], [0.9, SILL - 0.002], [-0.9, SILL - 0.002]], -0.95, [[-0.9, 0.52], [0.9, 0.52], [0.9, SILL - 0.002], [-0.9, SILL - 0.002]], 0.95);
  });
  for (const s of [1, -1])
    m.scope(s > 0 ? "right battery box" : "left battery box", () => {
      box(m, s, "equipment", -0.1, 0.8, 0.43, SILL - 0.004, 0.9, 1.4);
      const at = sidePlace(s, 1, 1.4), n = sideNormal(s, 1);
      surfaceDecal(m, "frameDark", at, n, [rect(-0.08, 0.45, 0.78, 0.46), rect(-0.08, 0.87, 0.78, 0.88), rect(0.34, 0.46, 0.35, 0.87)], 0.004);
      surfaceDecal(m, "stepEdge", at, n, [[[0.1, 0.63], [0.2, 0.63], [0.15, 0.72]]], 0.005);
      for (const u of [0.12, 0.56]) surfacePanel(m, "frameDark", at, n, rect(u, 0.83, u + 0.05, 0.9), -0.005, 0.02);
    });
  for (const s of [1, -1]) for (const k of [1, -1])
    m.scope("bogie bracket", () => {
      // the plate that comes down from the sill over the bolster's box
      const q: Ring = [[s * PIVOT - 0.3, SILL + 0.004], [s * PIVOT + 0.3, SILL + 0.004], [s * PIVOT + 0.17, 0.8], [s * PIVOT - 0.17, 0.8]];
      m.sweep(l.frame, "z", q, k * 1.3, q, k * 1.42);
    });
}

export function frame(m: MeshBuilder, l: Cd110Livery): void {
  m.scope("frame", () => middle(m, l));
  for (const s of [1, -1]) m.scope(s > 0 ? "right sill" : "left sill", () => sill(m, s, l));
  for (const s of [1, -1]) m.scope(s > 0 ? "front end" : "rear end", () => frameEnd(m, s, l));
}

// ---------------------------------------------------------------------------
// The bogie

const HALF = 1.4, R = 0.525, N = 20, AXLE = R * Math.cos(Math.PI / N);

function sideFrame(m: MeshBuilder, xc: number, k: number): void {
  const at = (u: number) => xc + u;
  // a plate standing on what is behind it, which hides its inner face; `both` closes that too
  const plate = (mat: string, q: Ring, z0: number, z1: number, both = false) => {
    const w = q.map(([u, y]): [number, number] => [at(u), y]);
    m.sweep(mat, "z", w, k * z0, w, k * z1, both);
    if (both) return;
    const face: Vec3[] = [];
    for (let i = 1; i + 1 < w.length; i++) for (const p of [w[0]!, w[i]!, w[i + 1]!]) face.push([p[0], p[1], k * z1]);
    m.facets(mat, face, [0, 0, k]);
  };
  m.scope("frame", () => {
    // a deep box beam arched over the axle boxes and dropping to the bolster between them
    for (const e of [-1, 1]) {
      const q = (r: Ring): Ring => r.map(([u, y]): [number, number] => [e * u, y]);
      plate("bogie", q([[0.92, 0.73], [2.02, 0.73], [2.08, 0.79], [2.08, 0.88], [0.92, 0.88]]), 0.86, 1.06, true);
      plate("bogie", q([[0.32, 0.6], [0.68, 0.52], [0.92, 0.73], [0.92, 0.88], [0.32, 0.88]]), 0.86, 1.06, true);
      plate("bogieLight", q([[0.94, 0.7], [2.0, 0.7], [2.0, 0.728], [0.94, 0.728]]), 0.88, 1.1);
    }
    plate("bogie", [[-0.32, 0.56], [0.32, 0.56], [0.32, 0.88], [-0.32, 0.88]], 0.86, 1.04, true);
  });
  for (const e of [-1, 1]) {
    const a = e * HALF;
    m.scope("axle box", () => {
      const body: Ring = [[a - 0.57, 0.42], [a - 0.5, 0.37], [a + 0.5, 0.37], [a + 0.57, 0.42], [a + 0.57, 0.66], [a + 0.52, 0.7], [a - 0.52, 0.7], [a - 0.57, 0.66]];
      plate("bogieBox", body, 0.84, 1.1, true);
      const disc = (mat: string, n: number, r: number, z0: number, z1: number) => plate(mat, ngon(n, r, Math.PI / n, a, AXLE), z0, z1);
      disc("bogieLight", 10, 0.2, 1.09, 1.135);
      disc("bogie", 10, 0.155, 1.13, 1.165);
      disc("bogieLight", 6, 0.07, 1.16, 1.205);
      // the hangers with their feet, either side of the cover
      for (const d of [-0.37, 0.37]) {
        plate("bogieLight", [[a + d - 0.028, 0.56], [a + d + 0.028, 0.56], [a + d + 0.028, 0.9], [a + d - 0.028, 0.9]], 1.09, 1.13);
        plate("bogieLight", [[a + d - 0.09, 0.49], [a + d + 0.09, 0.49], [a + d + 0.12, 0.555], [a + d - 0.12, 0.555]], 1.09, 1.145);
      }
    });
    m.scope("swing link", () => {
      const u = e * 0.62;
      for (const d of [-0.055, 0.055]) plate("bogieLight", [[u + d - 0.02, 0.27], [u + d + 0.02, 0.27], [u + d + 0.02, 0.66], [u + d - 0.02, 0.66]], 1.06, 1.12, true);
      for (const y of [0.63, 0.32]) plate("bogie", ngon(6, 0.066, 0, u, y), 1.04, 1.16, true);
      plate("bogieLight", [[u - 0.1, 0.68], [u + 0.1, 0.68], [u + 0.06, 0.8], [u - 0.06, 0.8]], 1.05, 1.13);
    });
    m.scope("brake rigging", () => {
      plate("bogie", [[e * 0.72, 0.275], [e * 2.02, 0.275], [e * 2.02, 0.3], [e * 0.72, 0.3]], 0.86, 0.9, true);
      for (const d of [-0.6, 0.6]) {
        // the shoe against the tyre and its hanger
        const g = a + d, t = Math.sign(d);
        plate("bogieLight", [[g - t * 0.05, 0.36], [g + t * 0.03, 0.34], [g + t * 0.03, 0.66], [g - t * 0.05, 0.66]], 0.69, 0.79, true);
      }
      // the sand pipe and the air hose at the bogie's outer corner
      const p: Vec3[] = [[at(e * 1.98), 0.86, k * 1.12], [at(e * 2.05), 0.5, k * 1.08], [at(e * 1.98), 0.2, k * 0.78]];
      for (let i = 1; i < p.length; i++) m.rod("bogieLight", p[i - 1]!, p[i]!, 0.022, 4);
    });
  }
  m.scope("bolster", () => {
    plate("bogie", [[-0.68, 0.17], [0.68, 0.17], [0.68, 0.262], [-0.68, 0.262]], 0.88, 1.16, true);
    plate("bogieBox", [[-0.22, 0.5], [0.22, 0.5], [0.22, 0.78], [-0.22, 0.78]], 0.98, 1.25);
    // the flat coil under the box, wide as it is high, and the damper before it
    for (let i = 0; i < 3; i++) m.prism("spring", ngon(10, 0.23, 0, at(0), k * 1.02), 0.275 + i * 0.074, 0.318 + i * 0.074);
    m.cap("spring", ngon(10, 0.23, 0, at(0), k * 1.02), 0.275, false);
    m.prism("bogie", ngon(8, 0.17, 0, at(0), k * 1.02), 0.262, 0.502, false);
    m.prism("bogieLight", ngon(6, 0.05, 0, at(0), k * 1.27), 0.24, 0.6);
  });
}

function bogieAt(m: MeshBuilder, xc: number): void {
  for (const d of [-HALF, HALF])
    m.scope("wheelset", () => {
      const x = xc + d, axle = ngon(6, 0.08, 0, x, AXLE);
      m.sweep("steel", "z", axle, -1.0, axle, 1.0);
      for (const k of [1, -1]) {
        const tyre = ngon(N, R, Math.PI / N, x, AXLE), disc = ngon(12, R * 0.84, 0, x, AXLE);
        m.sweep("steel", "z", tyre, k * 0.665, tyre, k * 0.8);
        const face: Vec3[] = [];
        for (let i = 1; i + 1 < disc.length; i++) for (const p of [disc[0]!, disc[i]!, disc[i + 1]!]) face.push([p[0], p[1], k * 0.808]);
        m.facets("wheel", face, [0, 0, k]);
        m.sweep("wheel", "z", ngon(8, 0.17, 0, x, AXLE), k * 0.81, ngon(8, 0.13, 0, x, AXLE), k * 0.845);
      }
    });
  for (const k of [1, -1]) m.scope(k > 0 ? "right side" : "left side", () => sideFrame(m, xc, k));
  m.scope("cross members", () => {
    const beam = (mat: string, x0: number, x1: number, y0: number, y1: number, w: number) => {
      const q: Ring = [[-w, y0], [w, y0], [w, y1], [-w, y1]];
      m.sweep(mat, "x", q, xc + x0, q, xc + x1);
    };
    beam("bogie", -0.5, 0.5, 0.42, 0.8, 0.862);
    // the traction motors' cases and the brake gear fill the frame between the wheels
    beam("underframe", -1.95, 1.95, 0.34, 0.735, 0.6);
    for (const e of [-1, 1]) {
      beam("bogie", e > 0 ? 1.96 : -2.06, e > 0 ? 2.06 : -1.96, 0.74, 0.86, 0.864);
      const motor = ngon(12, 0.29, 0, xc + e * 0.86, AXLE + 0.02);
      m.sweep("bogie", "z", motor, -0.58, motor, 0.58);
    }
  });
}

export function bogies(m: MeshBuilder): void {
  for (const s of [1, -1]) m.scope(s > 0 ? "front bogie" : "rear bogie", () => m.bogie(() => bogieAt(m, s * PIVOT)));
}
