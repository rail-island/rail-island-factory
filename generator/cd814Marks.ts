// The lettering of the CD 814 / 914 "Regionova" (cd814.ts): the lower-case "regionova" word with its two
// swashes and the CD emblem (the mask and the sides of 814 060 and 914 060), and the "RegioNova" of the blue
// scheme (814 016). Everything is flat triangles (u to the reader's right, v up); the caller lays them on.
// The stroke font of letters.ts has capitals only, so the few small letters needed are here.

import { emblem } from "./cd163.ts";
import { letters, wordWidth } from "./letters.ts";

type P2 = [number, number];
export interface Mark { mat: string; tris: P2[] }

/** A small letter: its width and its strokes in units of the x height. */
interface Small { w: number; lines: ReadonlyArray<ReadonlyArray<P2>> }
const RING: P2[] = [[0.25, 0], [0, 0.25], [0, 0.75], [0.25, 1], [0.7, 1], [0.95, 0.75], [0.95, 0.25], [0.7, 0], [0.25, 0]];
const HOOK: P2[] = [[0, 0.75], [0.3, 1], [0.7, 1], [0.95, 0.75], [0.95, 0]];
const CEE: P2[] = [[0.9, 0.85], [0.7, 1], [0.25, 1], [0, 0.75], [0, 0.25], [0.25, 0], [0.7, 0], [0.9, 0.15]];
const AY: P2[][] = [[[0.1, 1], [0.7, 1], [0.95, 0.78], [0.95, 0]], [[0.95, 0.58], [0.25, 0.58], [0, 0.4], [0, 0.2], [0.22, 0], [0.6, 0], [0.95, 0.2]]];
const SMALL: Record<string, Small> = {
  a: { w: 0.95, lines: AY },
  "\u00E1": { w: 0.95, lines: [...AY, [[0.4, 1.25], [0.7, 1.5]]] },
  c: { w: 0.9, lines: [CEE] },
  "\u010D": { w: 0.9, lines: [CEE, [[0.2, 1.5], [0.45, 1.25], [0.7, 1.5]]] },
  e: { w: 0.95, lines: [[[0, 0.52], [0.95, 0.52], [0.95, 0.75], [0.7, 1], [0.25, 1], [0, 0.75], [0, 0.25], [0.25, 0], [0.88, 0]]] },
  g: { w: 0.95, lines: [RING, [[0.95, 1], [0.95, -0.2], [0.7, -0.42], [0.1, -0.42]]] },
  h: { w: 0.95, lines: [[[0, 0], [0, 1.45]], HOOK] },
  i: { w: 0.1, lines: [[[0.05, 0], [0.05, 1]], [[0.05, 1.3], [0.05, 1.45]]] },
  j: { w: 0.25, lines: [[[0.2, 1], [0.2, -0.3], [0, -0.42]], [[0.2, 1.3], [0.2, 1.45]]] },
  k: { w: 0.85, lines: [[[0, 0], [0, 1.45]], [[0.8, 1], [0, 0.42]], [[0.25, 0.6], [0.85, 0]]] },
  n: { w: 0.95, lines: [[[0, 0], [0, 1]], HOOK] },
  o: { w: 0.95, lines: [RING] },
  r: { w: 0.6, lines: [[[0, 0], [0, 1]], [[0, 0.7], [0.28, 1], [0.6, 1]]] },
  s: { w: 0.85, lines: [[[0.8, 0.88], [0.6, 1], [0.2, 1], [0, 0.8], [0.15, 0.58], [0.65, 0.45], [0.85, 0.22], [0.65, 0], [0.2, 0], [0, 0.12]]] },
  v: { w: 0.95, lines: [[[0, 1], [0.45, 0], [0.95, 1]]] },
};

/** Bars t thick along a polyline, each reaching half a thickness past its ends. */
function strokes(line: ReadonlyArray<P2>, t: number): P2[] {
  const out: P2[] = [];
  for (let i = 0; i + 1 < line.length; i++) {
    const a = line[i]!, b = line[i + 1]!;
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
    const ux = (dx / l) * (t / 2), uy = (dy / l) * (t / 2);
    const ax = a[0] - ux * 0.7, ay = a[1] - uy * 0.7, bx = b[0] + ux * 0.7, by = b[1] + uy * 0.7;
    const p0: P2 = [ax - uy, ay + ux], p1: P2 = [bx - uy, by + ux], p2: P2 = [bx + uy, by - ux], p3: P2 = [ax + uy, ay - ux];
    out.push(p0, p1, p2, p0, p2, p3);
  }
  return out;
}

/** `text` in small letters of x height h from (u, v): `wide` the letter's width over its height; returns the end u. */
function small(text: string, u: number, v: number, h: number, wide: number, weight: number, slant: number, gap: number, out: P2[]): number {
  const t = weight * h;
  let cu = u;
  for (const ch of text) {
    const g = SMALL[ch];
    if (!g) throw new Error(`no small letter ${ch}`);
    for (const line of g.lines) {
      const pts = line.map(([x, y]): P2 => [cu + t / 2 + x * h * wide, v + t / 2 + y * (h - t)]);
      for (const [a, b] of strokes(pts, t)) out.push([a + slant * (b - v), b]);
    }
    cu += g.w * h * wide + t + gap * h;
  }
  return cu;
}

/** A band of thickness 0 at its ends and `t` in the middle along an arc through three points (a parabola). */
function swash(a: P2, top: P2, b: P2, t: number, n = 8): P2[] {
  const at = (k: number): P2 => {
    const c: P2 = [2 * top[0] - (a[0] + b[0]) / 2, 2 * top[1] - (a[1] + b[1]) / 2];
    const q = 1 - k;
    return [q * q * a[0] + 2 * q * k * c[0] + k * k * b[0], q * q * a[1] + 2 * q * k * c[1] + k * k * b[1]];
  };
  const out: P2[] = [];
  const w = (k: number) => (t / 2) * (0.25 + 0.75 * Math.sin(Math.PI * k));
  for (let i = 0; i < n; i++) {
    const [k0, k1] = [i / n, (i + 1) / n];
    const [p, q] = [at(k0), at(k1)];
    out.push([p[0], p[1] - w(k0)], [q[0], q[1] - w(k1)], [q[0], q[1] + w(k1)], [p[0], p[1] - w(k0)], [q[0], q[1] + w(k1)], [p[0], p[1] + w(k0)]);
  }
  return out;
}

export interface RegionovaInk { regio: string; nova: string; emblem: string; under: string }

/**
 * The regionova sign, `w` wide from u = 0 (the emblem included), the word's foot at v = 0:
 * proportions of the mask of 814 060 (1.0 m wide: letters 0.10 m, the orange swash over
 * "regio", the blue one under "nova", "jihoceska" over the word's end where `region` is set).
 */
export function regionova(w: number, ink: RegionovaInk, region = false): Mark[] {
  const k = w / 1.0;
  const regio: P2[] = [];
  const nova: P2[] = [];
  const h = 0.098;
  let u = small("regio", 0.05, 0, h, 0.62, 0.26, 0.18, 0.1, regio);
  u = small("nova", u, 0, h, 0.62, 0.26, 0.18, 0.1, nova);
  const cd = emblem(u + 0.07, 0, 0.1, false);
  const s = 0.78 / (u + 0.0);
  const fit = (t: P2[]): P2[] => t.map(([a, b]): P2 => [a * s * k, b * k]);
  const cdAt = (u + 0.07) * s;
  const out: Mark[] = [
    { mat: ink.regio, tris: fit(regio) },
    { mat: ink.nova, tris: [...fit(nova), ...swash([0.0, 0.125], [0.13, 0.2], [0.36, 0.17], 0.026).map(([a, b]): P2 => [a * k, b * k])] },
    { mat: ink.under, tris: swash([0.47, -0.02], [0.68, -0.115], [0.84, -0.0], 0.026).map(([a, b]): P2 => [a * k, b * k]) },
    { mat: ink.emblem, tris: cd.map(([a, b]): P2 => [(cdAt + (a - (u + 0.07))) * k, b * k]) },
  ];
  if (region) {
    const top: P2[] = [];
    small("jiho\u010Desk\u00E1", 0.39, 0.165, 0.042, 0.75, 0.2, 0, 0.32, top);
    out[0]!.tris.push(...top.map(([a, b]): P2 => [a * k, b * k]));
  }
  return out;
}

/** The blue scheme's "RegioNova" (814 016): the light "Regio" with its stars and the bold "Nova", `h` the capitals' height. */
export function regioNova(h: number, regioInk: string, novaInk: string): Mark[] {
  const x = h * 0.72;
  const a: P2[] = letters("R", 0.18 * h, 0, h * 0.86, false, { weight: 0.16, width: 0.6 });
  let u = 0.18 * h + wordWidth("R", h * 0.86, { width: 0.6 }) + 0.1 * h;
  u = small("egio", u, 0, h * 0.6, 0.62, 0.24, 0, 0.12, a);
  for (const [cx, cy, r] of [[0.0, h * 1.0, h * 0.17], [h * 0.3, h * 1.16, h * 0.1], [h * 0.04, h * 0.08, h * 0.14]] as Array<[number, number, number]>)
    a.push(...strokes([[cx - r * 0.7, cy - r], [cx + r * 0.7, cy + r]], r * 0.45), ...strokes([[cx - r * 0.7, cy + r], [cx + r * 0.7, cy - r]], r * 0.45));
  const b: P2[] = letters("N", u + 0.06 * h, 0, h, false, { weight: 0.2, width: 0.62 });
  small("ova", u + 0.06 * h + wordWidth("N", h, { width: 0.62 }) + 0.12 * h, 0, x, 0.6, 0.26, 0, 0.12, b);
  return [{ mat: regioInk, tris: a }, { mat: novaInk, tris: b }];
}
