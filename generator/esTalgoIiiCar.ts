// The Talgo III's cars behind the tail's drum (esTalgoIii.ts): the doors with their tall oval window, the ribs
// round the whole section, the louvred hatches, window bars, plain sheets, script and numbers on the sides, and
// the single wheel pairs under the joints with their guide arms. Positions are d behind the ribbed body's front
// (the tail car's `JOIN` behind its tip), read through the photographs' solved cameras (esTalgoIiiShape.ts).

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { extrude } from "./dieselParts.ts";
import { openable, plugMove } from "./doors.ts";
import { crownPoint, halfSlice, sideDecal, sideLettering, sidePanel, type SliceBody } from "./sliceBody.ts";
import { block, side } from "./vehicleParts.ts";
import { A, annulus, B, C, DOME_LINE, fan, HIGH_LINE, LOW_LINE, oval, quad, S, talgoScript, Y } from "./esTalgoIiiShape.ts";

export const NUMBER = "TG1-26";
export const WHEEL_R = 0.4;
/** The ribs' pitch: twelve and a half to the metre (Granada). */
export const PITCH = 0.085;

/** The windows' sill and head; the lookout's over the drum's edge. */
export const WIN: readonly [number, number] = [1.42, 2.18], LOOKOUT: readonly [number, number] = [1.97, 2.63];
/** The doors: sill and head, the oval window's sill, head and half width. */
export const DOOR: readonly [number, number] = [0.66, 2.62], OVAL: readonly [number, number] = [1.42, 2.18], OVAL_HW = 0.36;

/** The tail car (Granada and Irun agree within 0.1 m): the lookout, two windows, the door, one window. */
export const TAIL = { lookout: [0.03, 1.17] as [number, number], windows: [[3.35, 4.46], [4.8, 5.9], [8.65, 9.77]] as Array<[number, number]>, door: [6.8, 7.8] as [number, number], axle: 1.8 };
/** An intermediate car: the air conditioning's hatch, four wide windows, the door at the other end. */
export const MID = { hatch: [0.41, 1.55] as [number, number], windows: [[1.89, 3.5], [3.8, 5.42], [5.74, 7.37], [7.7, 9.33]] as Array<[number, number]>, door: [9.56, 10.52] as [number, number] };

type XOf = (d: number) => number;
const BANDS: ReadonlyArray<readonly [number, number, string]> = [[0, LOW_LINE[0], "silver"], [LOW_LINE[0], LOW_LINE[1], "line"], [LOW_LINE[1], HIGH_LINE[0], "red"], [HIGH_LINE[0], HIGH_LINE[1], "line"], [HIGH_LINE[1], 9, "silver"]];

/** A door: the body's bands and ribs run on over the leaf, the oval window in its bright ring stands in the red. */
export function drawDoor(m: MeshBuilder, b: SliceBody, X: XOf, s: number, d0: number, d1: number, slide: number): boolean {
  const k = 0.02, [y0, y1] = DOOR, dm = (d0 + d1) / 2;
  m.scope("outline", () => {
    for (const [a, e] of [[d0, d0 + k], [d1 - k, d1]] as const) for (const [ya, yb] of [[y0, Y], [Y, y1]] as const) sidePanel(m, b, X, s, "rubber", a, e, ya, yb, 0.004, 0.03);
    sidePanel(m, b, X, s, "rubber", d0 + k, d1 - k, y0, y0 + k, 0.004, 0.03);
    sidePanel(m, b, X, s, "rubber", d0 + k, d1 - k, y1 - k, y1, 0.004, 0.03);
  });
  const dx = X(d0 + slide * (d1 - d0)) - X(d0);
  openable(m, (mm, o) => mm.moved(plugMove(o, s, dx), () => {
    mm.scope("leaf", () => {
      for (const [a, e, mat] of BANDS) for (const [p, q] of [[Math.max(a, y0 + k), Math.min(e, Y)], [Math.max(a, Y), Math.min(e, y1 - k)]] as const)
        if (q - p > 1e-6) sidePanel(mm, b, X, s, mat, d0 + k, d1 - k, p, q, 0.008, 0.003);
      const ribs = (from: number, to: number) => { for (let y = from; y + 0.018 < to; y += PITCH) for (const [dy, mat] of [[0, "flute"], [0.026, "crest"]] as const) if (y + dy + 0.018 < to) sideDecal(mm, b, X, s, mat, [[d0 + 0.03, y + dy], [d1 - 0.03, y + dy], [d1 - 0.03, y + dy + 0.018], [d0 + 0.03, y + dy], [d1 - 0.03, y + dy + 0.018], [d0 + 0.03, y + dy + 0.018]], 0.0105); };
      ribs(LOW_RIBS, LOW_LINE[0]);
      ribs(HIGH_RIBS, y1 - k);
    });
    mm.scope("glass", () => {
      const at = (o: readonly Pt[]): Pt[] => o.map(([u, v]): Pt => [dm + u, (OVAL[0] + OVAL[1]) / 2 + v]);
      const h = (OVAL[1] - OVAL[0]) / 2, outer = at(oval(OVAL_HW, h, 20)), inner = at(oval(OVAL_HW - 0.045, h - 0.045, 20));
      sideDecal(mm, b, X, s, "frameSilver", annulus(outer, inner), 0.014);
      sideDecal(mm, b, X, s, "glass", fan(inner), 0.0135);
    });
    mm.scope("handle", () => { const h = slide > 0 ? d0 + 0.07 : d1 - 0.07; sidePanel(mm, b, X, s, "frameSilver", h - 0.01, h + 0.01, 1.4, 1.54, 0.03, 0.02); });
  }));
  return true;
}

/** The first rib of the lower and the upper field, in step with each other over the smooth red band. */
export const LOW_RIBS = A + 0.03, HIGH_RIBS = HIGH_LINE[1] + 0.03;

/** The body's outline as a path round one half from height y0 up to the crown's half width z1, cut into the shell's own flat pieces. */
function ribPath(b: SliceBody, d: number, from: number, to: number): Pt[] {
  const h = halfSlice(b, d), out: Pt[] = [];
  for (let i = from; i <= to; i++) out.push(h[i]!);
  return out;
}

/** Ribs along the car on a stretch of outline: a dark groove and a bright crest every `PITCH`, each on one flat piece. */
function ribs(m: MeshBuilder, X: XOf, path: readonly Pt[], start: number, d0: number, d1: number): void {
  let at = 0;
  let next = start;
  const flute: Vec3[] = [], crest: Vec3[] = [];
  let normal: Pt = [1, 0];
  for (let i = 0; i + 1 < path.length; i++) {
    const [za, ya] = path[i]!, [zb, yb] = path[i + 1]!, l = Math.hypot(zb - za, yb - ya);
    if (l < 1e-6) continue;
    const tz = (zb - za) / l, ty = (yb - ya) / l;
    normal = [ty, -tz];
    for (; next < at + l; next += PITCH)
      for (const [off, list] of [[0, flute], [0.026, crest]] as const) {
        const u = Math.min(Math.max(next - at + off, 0), l), v = Math.min(u + 0.018, l);
        if (v - u < 0.006) continue;
        for (const s of [1, -1]) {
          const p = (q: number, d: number): Vec3 => [X(d), ya + ty * q + normal[1] * 0.004, s * (za + tz * q + normal[0] * 0.004)];
          list.push(...quad(p(u, d0), p(u, d1), p(v, d1), p(v, d0)));
        }
      }
    // each flat piece's own normal, once a side
    for (const s of [1, -1]) {
      for (const [list, mat] of [[flute, "flute"], [crest, "crest"]] as const) {
        const mine = list.filter((q) => Math.sign(q[2]) === s);
        if (mine.length) m.facets(mat, mine, [0, normal[1], s * normal[0]]);
      }
    }
    flute.length = 0;
    crest.length = 0;
    at += l;
  }
}

/** A bar across a window: over its glass, in the frame's bright metal. */
const bar = (m: MeshBuilder, b: SliceBody, X: XOf, s: number, d0: number, d1: number, y0: number, y1: number): void => sidePanel(m, b, X, s, "frameSilver", d0, d1, y0, y1, 0.02, 0.012);

/** A thin dark outline on the side, bent at the belly. */
function outline(m: MeshBuilder, b: SliceBody, X: XOf, s: number, d0: number, d1: number, y0: number, y1: number): void {
  const t = 0.012;
  for (const [a, e] of [[d0, d0 + t], [d1 - t, d1]] as const) { sidePanel(m, b, X, s, "strap", a, e, y0, Y, 0.007, 0.004); sidePanel(m, b, X, s, "strap", a, e, Y, y1, 0.007, 0.004); }
  sidePanel(m, b, X, s, "strap", d0 + t, d1 - t, y0, y0 + t, 0.007, 0.004);
  sidePanel(m, b, X, s, "strap", d0 + t, d1 - t, y1 - t, y1, 0.007, 0.004);
}

/** The script on a side, centred at d, its foot at y. */
function sideScript(m: MeshBuilder, b: SliceBody, X: XOf, s: number, d: number, y: number, w: number): void {
  const dir = Math.sign(X(0) - X(1));
  sideDecal(m, b, X, s, "white", talgoScript(w).map(([u, v]): Pt => [d - dir * s * (u - w / 2), y + v]), 0.006);
}

/** Everything on a car's body the kit does not draw. */
export function carFittings(m: MeshBuilder, b: SliceBody, X: XOf, car: { end: boolean; length: number }): void {
  const L = car.length, h = halfSlice(b, 1), shoulder = h.findIndex((p) => p[1] > S + 1e-6) - 1;
  m.scope("roof ribs", () => ribs(m, X, ribPath(b, 1, shoulder, h.length - 1), 0.05, 0.012, L - 0.012));
  m.scope("skirt ribs", () => ribs(m, X, ribPath(b, 1, 1, 2), 0.04, 0.012, L - 0.012));
  m.scope("rib ends", () => {
    // the kit's ribs stop 0.3 m short of the body's ends: carried on to them
    for (const s of [1, -1]) for (const [lo, hi] of [[LOW_RIBS, LOW_LINE[0] - 0.03], [HIGH_RIBS, S - 0.03]] as const)
      for (const [off, mat] of [[0, "flute"], [0.026, "crest"]] as const) {
        const tris: Pt[] = [];
        for (let y = lo + off; y < hi + off; y += PITCH) for (const [p, q] of car.end ? [[L - 0.3, L - 0.012]] : [[0.012, 0.3], [L - 0.3, L - 0.012]]) tris.push([p!, y], [q!, y], [q!, y + 0.018], [p!, y], [q!, y + 0.018], [p!, y + 0.018]);
        sideDecal(m, b, X, s, mat, tris, 0.003);
      }
  });
  for (const s of [1, -1]) m.scope(s > 0 ? "right fittings" : "left fittings", () => {
    if (car.end) {
      const dl = (TAIL.lookout[0] + TAIL.lookout[1]) / 2;
      m.scope("lookout bar", () => bar(m, b, X, s, dl - 0.012, dl + 0.012, LOOKOUT[0] + 0.04, LOOKOUT[1] - 0.04));
      // the smooth sheet behind the drum below the band, and over it the edge round the lookout
      m.scope("plain sheet", () => { sidePanel(m, b, X, s, "silver", 0.004, 1.2, A, Y, 0.006, 0.02); sidePanel(m, b, X, s, "silver", 0.004, 1.2, Y, LOW_LINE[0], 0.006, 0.02); });
      m.scope("rubbing strip", () => { sidePanel(m, b, X, s, "strip", 0.3, 4.9, 0.83, 0.96, 0.022, 0.03); for (const y of [0.86, 0.91]) sidePanel(m, b, X, s, "strap", 0.32, 0.42, y, y + 0.02, 0.025, 0.004); });
      m.scope("script", () => sideScript(m, b, X, s, 2.0, 1.58, 0.62));
      m.scope("number", () => sideLettering(m, b, X, s, NUMBER, L - 0.42, 1.43, 0.09, "white", 0.006));
      // the wheel pair's linkage shows through a pocket in the body's lower edge
      m.scope("linkage pocket", () => {
        sidePanel(m, b, X, s, "recess", 1.45, 2.18, B + 0.004, B + 0.17, 0.007, 0.004);
        m.rod("spring", [X(1.55), B + 0.07, s * 1.3], [X(2.05), B + 0.05, s * 1.3], 0.04, 6);
        block(m, "bogie", Math.min(X(1.98), X(2.14)), Math.max(X(1.98), X(2.14)), B - 0.1, B + 0.12, ...side(s, 1.22, 1.33));
      });
    } else {
      m.scope("hatch", () => {
        const [d0, d1] = MID.hatch;
        outline(m, b, X, s, d0, d1, A, DOME_LINE[0]);
        for (const [a, e] of [[d0 + 0.2, d0 + 0.56], [d1 - 0.44, d1 - 0.08]] as const) m.scope("louvres", () => {
          sidePanel(m, b, X, s, "recess", a, e, 0.78, Y, 0.008, 0.01);
          sidePanel(m, b, X, s, "recess", a, e, Y, 1.57, 0.008, 0.01);
          const slats: Pt[] = [];
          for (let y = 0.83; y < 1.55; y += 0.075) slats.push([a + 0.02, y], [e - 0.02, y], [e - 0.02, y + 0.022], [a + 0.02, y], [e - 0.02, y + 0.022], [a + 0.02, y + 0.022]);
          sideDecal(m, b, X, s, "slat", slats, 0.012);
          sidePanel(m, b, X, s, "recess", a, e, 1.93, 2.02, 0.008, 0.01);
        });
      });
      // the second dark line, in line with the one at the dome's foot
      m.scope("upper line", () => { for (const [a, e] of [[0.004, L - 0.004]] as const) sidePanel(m, b, X, s, "line", a, e, DOME_LINE[0] + 0.005, DOME_LINE[1], 0.0055, 0.004); });
      m.scope("window bars", () => {
        // the first window's drop light, the last one's sliding pane
        const [p, q] = [MID.windows[0]!, MID.windows[3]!];
        bar(m, b, X, s, p[0] + 0.04, p[1] - 0.04, 1.88, 1.915);
        bar(m, b, X, s, q[1] - 0.62, q[1] - 0.59, WIN[0] + 0.04, WIN[1] - 0.04);
      });
    }
  });
  m.scope("underfloor", () => {
    // small boxes hanging under the low floor between the wheel pairs
    for (const [a, e, y] of car.end ? [[5.1, 5.75, 0.27], [6.1, 6.4, 0.32]] : [[3.0, 3.8, 0.28], [6.9, 7.6, 0.28]]) block(m, "under", X(e!), X(a!), y!, B - 0.001, -1.0, 1.0);
  });
  if (car.end) m.scope("roof vent", () => { const y = crownPoint(b, 6.2, 0)[1]; block(m, "recess", X(6.5), X(5.95), y - 0.03, C + 0.045, -0.16, 0.16); });
}

/**
 * A wheel pair ("rodal") at x: two wheels turning apart on a cranked yoke that passes under the floor, the axle
 * boxes, spring pots and the guide arms to the bodies' brackets at `arms` (+1 toward +X, -1 toward -X).
 */
export function wheelPair(m: MeshBuilder, x: number, arms: readonly number[]): void {
  const N = 20, r = WHEEL_R, ay = r * Math.cos(Math.PI / N);
  m.scope("wheelset", () => {
    for (const s of [-1, 1]) {
      extrude(m, "tread", "z", ngon(N, r, Math.PI / N, x, ay), side(s, 0.665, 0.8));
      extrude(m, "wheel", "z", ngon(16, r * 0.82, 0, x, ay), side(s, 0.8, 0.82));
      extrude(m, "spring", "z", ngon(12, 0.13, 0, x, ay), side(s, 0.82, 0.86));
      // no axle through the car: a stub into the yoke either side
      const stub = ngon(8, 0.07, 0, x, ay);
      m.sweep("steel", "z", stub, s * 0.665, stub, s * 0.56);
    }
  });
  m.scope("yoke", () => {
    block(m, "bogie", x - 0.13, x + 0.13, 0.17, 0.3, -0.6, 0.6);
    for (const s of [-1, 1]) block(m, "bogie", x - 0.13, x + 0.13, 0.17, 0.52, ...side(s, 0.5, 0.6));
  });
  for (const s of [-1, 1]) m.scope(s > 0 ? "right frame" : "left frame", () => {
    extrude(m, "bogie", "z", ngon(8, 0.13, Math.PI / 8, x, ay), side(s, 0.88, 1.08));
    extrude(m, "spring", "z", ngon(8, 0.08, Math.PI / 8, x, ay), side(s, 1.08, 1.11));
    for (const e of arms) {
      m.rod("bogie", [x + e * 0.08, ay, s * 0.98], [x + e * 0.8, 0.33, s * 1.0], 0.045, 6);
      block(m, "bogie", Math.min(x + e * 0.72, x + e * 0.9), Math.max(x + e * 0.72, x + e * 0.9), 0.25, 0.5, ...side(s, 0.92, 1.1));
      m.rod("spring", [x + e * 0.42, 0.24, s * 1.0], [x + e * 0.42, 0.5, s * 1.0], 0.065, 8);
    }
  });
}
