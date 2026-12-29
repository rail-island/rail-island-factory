// The Hochbahn's emblem as flat triangles about its centre, for the Hamburg DT1's sides (hhaDt1.ts): a red
// disc with the white castle, its gate and its letters in the disc's red. The fronts of the DT2 and the DT3
// draw the same mark on their skin (hhaDt3Face.ts `emblem`).

import { ngon } from "./meshBuilder.ts";
import type { Pt } from "./sliceLoft.ts";

const fan = (p: readonly Pt[]): Pt[] => { const out: Pt[] = []; for (let i = 1; i + 1 < p.length; i++) out.push(p[0]!, p[i]!, p[i + 1]!); return out; };

/** The mark `r` in radius: its disc, the castle on it, the gate on the castle. */
export function emblemTriangles(r: number): { disc: Pt[]; castle: Pt[]; gate: Pt[] } {
  const box = (a: number, e: number, y0: number, y1: number): Pt[] => fan([[a * r, y0 * r], [e * r, y0 * r], [e * r, y1 * r], [a * r, y1 * r]]);
  return {
    disc: fan(ngon(18, r, 0, 0, 0) as Pt[]),
    castle: [...box(-0.6, -0.22, 0.02, 0.5), ...box(0.22, 0.6, 0.02, 0.5), ...box(-0.18, 0.18, 0.02, 0.62), ...box(-0.6, 0.6, -0.6, -0.04)],
    gate: [...box(-0.16, 0.16, -0.6, -0.24)],
  };
}
