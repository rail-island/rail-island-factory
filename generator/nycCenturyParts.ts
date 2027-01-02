// The drawing of the 20th Century Limited's 1938 cars (nycCentury.ts) beyond the coach kit: the full-width end
// fairings, the observation car's round lounge end with its lighted name sign, the Pullman truck, the
// letterboard, roof grilles, aerial and underframe. Measures: assets/nyc-20th-century-limited/SOURCES.md.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { NoseShape } from "./carbodyKit.ts";
import { coil, extrude } from "./dieselParts.ts";
import { block, side } from "./vehicleParts.ts";
import { crownPane, halfSlice, sideLettering, sidePane, sidePanel, type SliceBody } from "./sliceBody.ts";
import { decalX } from "./usHoodKit.ts";
import type { Pt } from "./sliceLoft.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";

type Along = (d: number) => number;

/** The body between its end sheets, and the coupling plane beyond them: 85 ft over the couplers. */
export const L = 25.2;
export const GAP = 0.3525;
/** The observation car's body to its tip, and its coupler beyond. */
export const TAIL_L = 25.1;
export const TAIL_GAP = GAP + L - TAIL_L;
export const HALF = 1.525;
export const EAVES = 3.47;
export const CROWN = 4.11;
export const SKIRT_FOOT = 0.5;
export const SKIRT_TOP = 0.99;
/** The bright line over the skirt, the dark window band and its two stripes. */
export const BELT: Pt = [1.05, 1.09];
export const BAND: Pt = [1.995, 2.835];
export const STRIPES: readonly Pt[] = [[2.27, 2.37], [2.465, 2.565]];
export const WHEEL_R = 0.457;
/** The truck's wheelbase, 8 ft 6 in. */
export const TRUCK_BASE = 2.59;
/** Half the skirt's arch over a truck. */
export const TRUCK_CUT = 2.08;

/** The lounge end: half an ellipse in plan from a flat door panel, the roof rounding down to the eaves over it. */
export const TAIL_SHAPE: NoseShape = {
  len: 1.5, tip: 0.3, power: 2,
  C: [[0, 3.52], [0.05, 3.62], [0.15, 3.74], [0.3, 3.86], [0.6, 3.99], [0.9, 4.06], [1.2, 4.095], [1.5, CROWN]],
  S: [[0, EAVES], [1.5, EAVES]],
};

/** The full-width fairing over the gangway at end e: the body's own outline a hand's breadth in, the opening with its curtain. */
export function endFairing(m: MeshBuilder, b: SliceBody, X: Along, e: number): void {
  const x = X(e > 0 ? 0 : b.length), tip = x + e * 0.3;
  const half = halfSlice(b, e > 0 ? 0 : b.length).filter((p) => p[1] > 1.0).map((p): Pt => [p[0] * 0.975, 1.0 + (p[1] - 1.0) * 0.985]);
  const right = half.filter((p) => p[0] > 1e-6);
  const ring: Pt[] = [...right, [0, half[half.length - 1]![1]], ...[...right].reverse().map((p): Pt => [-p[0], p[1]])];
  const [a, c] = [x - e * 0.03, tip];
  m.sweep("fairing", "x", ring, Math.min(a, c), ring, Math.max(a, c));
  decalX(m, "grille", tip + e * 0.004, e, -0.43, 0.43, 1.18, 3.2);
  for (const s of [-1, 1]) decalX(m, "curtain", tip + e * 0.008, e, s > 0 ? 0.25 : -0.37, s > 0 ? 0.37 : -0.25, 1.2, 3.14);
  // the buffer plate under the gangway
  block(m, "truckDark", Math.min(x - e * 0.2, tip), Math.max(x - e * 0.2, tip), 1.0 - 0.1, 0.995, -0.75, 0.75);
}

/** PULLMAN (or the railroad) spaced out along the letterboard, the car's name under the window band. */
export function letterboard(m: MeshBuilder, b: SliceBody, X: Along, s: number, board: { text: string; d: number; span: number }, name: { text: string; d: number }): void {
  m.scope("letterboard", () => {
    const n = board.text.length, pitch = board.span / (n - 1);
    // d runs toward -X: the first letter stands at the reader's left, -X on the right side and +X on the left
    [...board.text].forEach((ch, i) => { if (ch !== " ") sideLettering(m, b, X, s, ch, board.d + s * (board.span / 2 - i * pitch), 3.04, 0.2, "letter", 0.006, 0.042); });
  });
  m.scope("name", () => sideLettering(m, b, X, s, name.text, name.d, 1.56, 0.13, "letter", 0.006, 0.024));
  // the shop's tow rail low at the blind end
  m.scope("hand rail", () => {
    if (b.length < L) return;
    const z = s * (HALF + 0.05);
    m.rod("handrail", [X(b.length - 0.45), 1.6, z], [X(b.length - 1.15), 1.6, z], 0.014, 6);
    for (const d of [0.45, 1.15]) m.rod("handrail", [X(b.length - d), 1.6, z], [X(b.length - d), 1.6, s * (HALF - 0.03)], 0.014, 5);
  });
}

/** The small square vents high in the letterboard. */
export function sideVents(m: MeshBuilder, b: SliceBody, X: Along, s: number, at: readonly number[]): void {
  for (const d of at) sidePanel(m, b, X, s, "vent", d - 0.125, d + 0.125, 3.29, 3.4, 0.006, 0.003);
}

/** The mail car's own: the post office's lettering in the gap of the stripes, and at each door a grab rail, a stirrup ladder and, at the post office's two doors, the mail catcher's arm folded across. */
export function mailFittings(m: MeshBuilder, b: SliceBody, X: Along, doors: ReadonlyArray<readonly [number, number]>, gap: readonly [number, number]): void {
  const dm = (gap[0] + gap[1]) / 2;
  for (const s of [1, -1]) {
    m.scope("post office", () => {
      sideLettering(m, b, X, s, "UNITED STATES MAIL", dm, 2.47, 0.17, "letter", 0.006, 0.03);
      sideLettering(m, b, X, s, "RAILWAY POST OFFICE", dm, 2.2, 0.17, "letter", 0.006, 0.03);
    });
    const z = s * (HALF + 0.05), foot = s * (HALF - 0.03);
    doors.forEach(([d0, d1], i) => {
      // the leaf slides away from the rail's side: the rail on the +X side, on the baggage door behind it
      const at = i === 2 ? d1 + 0.1 : d0 - 0.1;
      m.scope("grab rail", () => {
        m.rod("handrail", [X(at), 1.35, z], [X(at), 2.0, z], 0.014, 6);
        for (const y of [1.35, 2.0]) m.rod("handrail", [X(at), y, z], [X(at), y, foot], 0.014, 5);
      });
      m.scope("ladder", () => {
        const [a, e] = i === 2 ? [d1 - 0.5, d1 - 0.05] : [(d0 + d1) / 2 - 0.25, (d0 + d1) / 2 + 0.25], zl = s * (HALF - 0.01);
        for (const d of [a, e]) m.rod("truckFrame", [X(d), 0.42, zl], [X(d), 1.03, zl], 0.016, 5);
        for (const y of [0.44, 0.74]) m.rod("truckFrame", [X(a), y, zl], [X(e), y, zl], 0.016, 5);
      });
      if (i < 2) m.scope("mail catcher", () => {
        const zc = s * (HALF + 0.085), y = 2.58;
        m.rod("truckFrame", [X(d0 - 0.05), y, zc], [X(d1 + 0.05), y, zc], 0.02, 6);
        m.rod("truckFrame", [X(d0 + 0.1), y, zc], [X(d1 - 0.15), y - 0.3, zc], 0.018, 5);
        for (const d of [d0 - 0.05, d1 + 0.05]) m.rod("truckFrame", [X(d), y, zc], [X(d), y, foot], 0.02, 5);
      });
    });
  }
}

/** A dark louvred opening on both flanks of the roof. */
export function roofGrille(m: MeshBuilder, b: SliceBody, X: Along, d0: number, d1: number): void {
  for (const s of [1, -1]) {
    crownPane(m, b, X, s, "sash", [d0 - 0.03, d1 + 0.03], [0.77, 1.28], 0.008);
    crownPane(m, b, X, s, "grille", [d0, d1], [0.8, 1.25], 0.014);
  }
}

/** The observation car's radio aerial: a wire on short posts along the crown. */
export function roofAerial(m: MeshBuilder, X: Along): void {
  m.scope("aerial", () => {
    const y = CROWN + 0.16;
    for (let i = 0; i < 10; i++) m.rod("truckFrame", [X(4.2 + i * 1.75), CROWN - 0.03, 0.3], [X(4.2 + i * 1.75), y + 0.02, 0.3], 0.018, 5);
    m.rod("truckFrame", [X(3.9), y, 0.3], [X(20.25), y, 0.3], 0.01, 4);
  });
}

/** Tanks, battery boxes and the air conditioning's machinery showing under the skirt. */
export function underframe(m: MeshBuilder, b: SliceBody, X: Along, trucks: readonly [number, number]): void {
  const mid = (trucks[0] + trucks[1]) / 2;
  const box = (mat: string, d0: number, d1: number, y0: number, z0: number, z1: number) => block(m, mat, X(d1), X(d0), y0, 0.72, z0, z1);
  for (const s of [1, -1]) {
    box("box", mid - 4.6, mid - 2.3, 0.33, ...side(s, 0.45, 1.16));
    box("truckDark", mid - 1.5, mid + 0.8, 0.38, ...side(s, 0.3, 1.14));
    box("box", mid + 2.0, mid + 4.1, 0.35, ...side(s, 0.5, 1.15));
  }
  const tank = ngon(10, 0.2, 0, 0.52, 0);
  m.sweep("truckDark", "x", tank.map(([y, z]): Pt => [z, y]).reverse(), X(mid + 6.3), tank.map(([y, z]): Pt => [z, y]).reverse(), X(mid + 4.5));
  void b;
}

/** The four-wheel Pullman truck: a cast frame arched over the boxes, the equalizer hung between them, coil springs, bright roller-bearing covers. */
export function pullmanTruck(m: MeshBuilder, xc: number): void {
  const N = 20, half = TRUCK_BASE / 2, ay = WHEEL_R * Math.cos(Math.PI / N);
  for (const k of [-half, half])
    m.scope("wheelset", () => {
      const x = xc + k, axle = ngon(8, 0.08, 0, x, ay);
      m.sweep("steel", "z", axle, -0.9, axle, 0.9);
      for (const s of [-1, 1]) {
        extrude(m, "steel", "z", ngon(N, WHEEL_R, Math.PI / N, x, ay), side(s, 0.665, 0.8));
        extrude(m, "wheel", "z", ngon(16, WHEEL_R * 0.82, 0, x, ay), side(s, 0.8, 0.82));
        m.scope("axle box", () => extrude(m, "truckFrame", "z", ngon(12, 0.19, 0, x, ay), side(s, 0.82, 1.1)));
        m.scope("box cover", () => extrude(m, "hub", "z", ngon(12, 0.105, 0, x, ay), side(s, 1.1, 1.125)));
      }
    });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      const plate = (mat: string, pts: Pt[], z0: number, z1: number) => extrude(m, mat, "z", pts.map(([u, v]): Pt => [xc + u, v]), side(s, z0, z1));
      plate("truckFrame", [[-half - 0.35, 0.76], [half + 0.35, 0.76], [half + 0.25, 0.88], [-half - 0.25, 0.88]], 0.9, 1.03);
      for (const k of [-1, 1]) {
        // the pedestal's legs beside each box, the tie under it, the frame's end drooping beyond
        for (const u of [-0.25, 0.25]) plate("truckFrame", [[k * half + u - 0.05, 0.3], [k * half + u + 0.05, 0.3], [k * half + u + 0.05, 0.758], [k * half + u - 0.05, 0.758]], 0.91, 1.04);
        plate("truckFrame", [[k * half - 0.3, 0.24], [k * half + 0.3, 0.24], [k * half + 0.3, 0.3], [k * half - 0.3, 0.3]], 0.91, 1.04);
        // the equalizer's arm down from the box
        const arm: Pt[] = [[0.52, 0.27], [0.62, 0.27], [half - 0.3, 0.56], [half - 0.3, 0.68], [half - 0.42, 0.68], [0.52, 0.4]];
        plate("truckDark", k > 0 ? arm : arm.map(([u, v]): Pt => [-u, v]).reverse(), 1.05, 1.1);
        coil(m, "spring", xc + k * 0.62, s * 0.97, 0.42, 0.77, 0.1, 3, 8);
        // the brake cylinder on the frame
        extrude(m, "box", "z", ngon(8, 0.1, Math.PI / 8, xc + k * 0.25, 0.64), side(s, 1.04, 1.2));
      }
      plate("truckDark", [[-0.52, 0.27], [0.52, 0.27], [0.52, 0.4], [-0.52, 0.4]], 1.05, 1.1);
    }
    for (const u of [-0.3, 0.3]) block(m, "truckDark", xc + u - 0.1, xc + u + 0.1, 0.55, 0.82, -0.9, 0.9);
    for (const u of [-half - 0.28, half + 0.28]) block(m, "truckDark", xc + u - 0.04, xc + u + 0.04, 0.78, 0.86, -0.9, 0.9);
  });
}

/** Letters on the tail's plane, read from behind the train: u runs to +z. */
function tailText(m: MeshBuilder, mat: string, x: number, text: string, zc: number, y: number, h: number, w: number, gap: number): void {
  m.facets(mat, strokeText(text, zc - strokeWidth(text, w, gap) / 2, y, h, w, gap, false, h * 0.17).map(([u, v]): Vec3 => [x, v, u]), [-1, 0, 0]);
}

/** The round lounge end: curved windows, the end door, the lighted name sign, the platform, rails and marker lamps. */
export function loungeEnd(m: MeshBuilder, b: SliceBody, X: Along): void {
  const T: Along = (t) => b.length - t; // t metres ahead of the tail's tip
  const x = X(b.length);
  const [y0, y1] = [2.02, 2.81];
  m.scope("lounge windows", () => {
    for (const s of [1, -1])
      for (const [t0, t1, n] of [[0.2, 0.7, 6], [0.9, 1.95, 8]] as const) {
        sidePane(m, b, X, s, "sash", [T(t1), T(t0)], [y0, y1], 0.016, n, 1);
        sidePane(m, b, X, s, "glass", [T(t1 - 0.035), T(t0 + 0.02)], [y0 + 0.035, y1 - 0.035], 0.026, n, 1);
      }
  });
  m.scope("end door", () => {
    for (const s of [-1, 1]) decalX(m, "band", x - 0.003, -1, s > 0 ? 0.3 : -0.312, s > 0 ? 0.312 : -0.3, 1.3, 3.36);
    decalX(m, "sash", x - 0.006, -1, -0.26, 0.26, 2.12, 2.84);
    decalX(m, "glass", x - 0.01, -1, -0.235, 0.235, 2.145, 2.815);
  });
  m.scope("rails", () => {
    for (const [y, w, off] of [[2.48, 0.39, 0.09], [2.21, 0.29, 0.06]] as const) {
      m.rod("handrail", [x - off, y, -w], [x - off, y, w], 0.014, 6);
      for (const s of [-1, 1]) m.rod("handrail", [x + 0.02, y, s * (w - 0.02)], [x - off, y, s * (w - 0.02)], 0.014, 5);
    }
  });
  m.scope("name sign", () => {
    // the box stands off the door, its face louvred over and under the name
    const f = x - 0.1;
    block(m, "sash", f, x + 0.01, 1.34, 2.1, -0.29, 0.29);
    decalX(m, "sign", f - 0.004, -1, -0.265, 0.265, 1.365, 2.075);
    for (let i = 0; i < 4; i++) decalX(m, "signRib", f - 0.008, -1, -0.255, 0.255, 1.385 + i * 0.05, 1.405 + i * 0.05);
    decalX(m, "signRib", f - 0.008, -1, -0.255, 0.255, 2.045, 2.06);
    tailText(m, "signInk", f - 0.01, "20", -0.1, 1.885, 0.14, 0.12, 0.035);
    tailText(m, "signInk", f - 0.01, "TH", 0.15, 1.955, 0.07, 0.06, 0.02);
    tailText(m, "signInk", f - 0.01, "CENTURY", 0, 1.745, 0.085, 0.05, 0.019);
    tailText(m, "signInk", f - 0.01, "LIMITED", 0, 1.605, 0.085, 0.05, 0.019);
  });
  m.scope("platform", () => {
    block(m, "recess", x - 0.24, x + 0.16, 1.1, 1.28, -0.66, 0.66);
    block(m, "truckFrame", x - 0.2, x + 0.02, 0.98, 1.1, -0.3, 0.3);
  });
  m.scope("coupler", () => {
    block(m, "truckDark", x - 0.2, x + 0.3, 0.79, 0.97, -0.12, 0.12);
    block(m, "knuckle", x - TAIL_GAP, x - 0.2, 0.68, 1.04, -0.17, 0.13);
    block(m, "knuckle", x - TAIL_GAP + 0.02, x - 0.22, 0.74, 0.98, 0.13, 0.25);
  });
  m.scope("marker lamps", () => {
    // teardrops on the side just under the eaves: pointed ahead, a red lens behind
    for (const s of [1, -1]) {
      const ring = (r: number): Pt[] => ngon(10, r, 0, s * (HALF + 0.03), 3.3).map(([z, y]): Pt => [z, y]);
      const at = (t: number) => X(T(t));
      m.sweep("side", "x", ring(0.075), at(2.0), ring(0.085), at(2.15));
      m.sweep("side", "x", ring(0.085), at(2.15), ring(0.02), at(2.5));
      m.sweep("lampRed", "x", ring(0.062), at(1.985), ring(0.062), at(2.0));
    }
  });
}
