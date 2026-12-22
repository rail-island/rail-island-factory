// What the two redrawn American buses share (gmScenicruiser.ts, blueBirdVision.ts): flat fittings,
// swept mouldings and rubber-set panes on a curved end (cabNose.ts), framed windows on a side,
// each at a few triangles.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { CabNose, Pt } from "./cabNose.ts";
import { flat, grown, laid } from "./bristolLodekka.ts";
import { sidePoint, type BusFrame } from "./busKit.ts";
import type { CityCtx } from "./cityBuses.ts";

/** A flat piece on a face at (lat, y), its outline about that point, `out` off the skin; `mat` walled down to the skin when `walled`. */
export function cap(m: MeshBuilder, n: CabNose, mat: string, lat: number, y: number, ring: readonly Pt[], out: number, walled = true, deep = 0.03): void {
  const f = n.frameAt(lat, y);
  const at = ([a, b]: Pt, o: number): Vec3 => [0, 1, 2].map((k) => f.p[k]! + f.t[k]! * a + f.b[k]! * b + f.n[k]! * o) as Vec3;
  flat(m, mat, ring.map((q) => at(q, out)), f.n);
  if (!walled) return;
  const mid = at([0, 0], 0);
  ring.forEach((q, i) => {
    const r = ring[(i + 1) % ring.length]!;
    const [a, b] = [at(q, out), at(r, out)];
    flat(m, mat, [a, b, at(r, -deep), at(q, -deep)], [0, 1, 2].map((k) => (a[k]! + b[k]!) / 2 - mid[k]! - f.n[k]! * out) as Vec3);
  });
}

/**
 * A moulding swept round an end through the columns `us` (cabNose.ts u): its section `prof` ([y, out of the
 * skin], from the bottom up), a colour a strip, pressed within `z` of the centre line, its ends closed.
 */
export function moulding(m: MeshBuilder, n: CabNose, prof: readonly Pt[], mats: readonly string[], us: readonly number[], z = 1.248): void {
  const ym = (prof[0]![0] + prof[prof.length - 1]![0]) / 2;
  const at = (u: number, [y, out]: Pt): Vec3 => {
    const [p, q] = [n.at(u, y).p, Math.abs(u) < 1.99 ? n.normal(u, ym) : ([0, 0, 1] as Vec3)];
    const l = Math.hypot(q[0], q[2]);
    const side = Math.sign(p[2]);
    const w = Math.abs(u) < 1.99 ? p[2] + (q[2] / l) * out : p[2] + side * out;
    return [Math.abs(u) < 1.99 ? p[0] + (q[0] / l) * out : p[0], y, Math.abs(w) > z ? side * z : w];
  };
  for (const [u, into] of [[us[0]!, 1], [us[us.length - 1]!, -1]] as const) {
    const [p, q] = [n.at(u, ym).p, n.at(u + into * 0.1, ym).p];
    flat(m, mats[mats.length - 1]!, prof.map((k) => at(u, k)), [p[0] - q[0], 0, p[2] - q[2]]);
  }
  for (let i = 0; i + 1 < us.length; i++) {
    const [a, b] = [us[i]!, us[i + 1]!];
    const o = Math.abs(a + b) > 3.99 ? ([0, 0, Math.sign(n.at(a, ym).p[2])] as Vec3) : n.normal((a + b) / 2, ym);
    const l = Math.hypot(o[0], o[2]);
    for (let k = 0; k + 1 < prof.length; k++) {
      const [p, q] = [prof[k]!, prof[k + 1]!];
      const [dy, dout] = [q[0] - p[0], q[1] - p[1]];
      flat(m, mats[k]!, [at(a, p), at(b, p), at(b, q), at(a, q)], [(o[0] / l) * dy, -dout, (o[2] / l) * dy]);
    }
  }
}

/** The columns a moulding bends at round a whole end. */
export const ROUND = [-2.6, -2, -1.67, -1.33, -1, 0, 1, 1.33, 1.67, 2, 2.6] as const;
/** A flute's section: a ridge at `y`. */
export const RIDGE = (y: number): Pt[] => [[y - 0.022, -0.003], [y - 0.01, 0.017], [y + 0.022, -0.003]];

/** A pane in a dark rubber `rim` wide, painted on a face. */
export function glazed(m: MeshBuilder, n: CabNose, ring: readonly Pt[], rim: number, mat: string, walled = false): void {
  laid(m, n, "black", grown(ring, rim), 0.002, walled);
  laid(m, n, mat, ring, 0.0045);
}

/** A round-cornered window in its bright frame on `f`, its leaning divider from `[u, y0]` to `[u, y1]`. */
export function framedWindow(c: CityCtx, f: BusFrame, sd: number, ring: readonly Pt[], divide: readonly [Pt, Pt] | null, frame = 0.045, glass = "glassDark"): void {
  const m = c.m();
  const at = ([u, y]: Pt, out: number): Vec3 => sidePoint(f, sd, c.x(u), y, out);
  flat(m, "trim", grown(ring, frame).map((p) => at(p, 0.0035)), [0, 0, sd]);
  flat(m, glass, ring.map((p) => at(p, 0.0065)), [0, 0, sd]);
  if (divide) {
    const [[a, y0], [b, y1]] = divide;
    flat(m, "trim", ([[a - 0.017, y0], [a + 0.017, y0], [b + 0.017, y1], [b - 0.017, y1]] as Pt[]).map((p) => at(p, 0.0095)), [0, 0, sd]);
  }
}
