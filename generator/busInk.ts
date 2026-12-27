// Lines, panels, lettering and lamps laid on a bus's curved face (busFace.ts), the panes of a
// bonded window band and hanging mirrors: shared by tedomC12.ts, tedomKronos.ts, solarisUrbino15.ts and solarisUrbinoIv.ts.

import type { CityCtx } from "./cityBuses.ts";
import type { CabNose, NoseLayer, NoseQuery, Pt } from "./cabNose.ts";
import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { archOutline, halfWidth } from "./busBody.ts";
import { sideSlab } from "./busKit.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";

export const boxAt = (w: number, h: number): Pt[] => [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];

/** A quadrilateral on the skin, corners counter-clockwise from its lower left, in `k` pieces across. */
export function quadOn(n: CabNose, mat: string, q: readonly [Pt, Pt, Pt, Pt], proud: number, k = 1): void {
  const mix = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  for (let i = 0; i < k; i++) {
    const [s, t] = [i / k, (i + 1) / k];
    const [a, b, c, d] = [mix(q[0], q[1], s), mix(q[0], q[1], t), mix(q[3], q[2], t), mix(q[3], q[2], s)];
    n.decal(mat, [a, b, c, a, c, d], proud);
  }
}

/** A rectangle on the skin. */
export const rectOn = (n: CabNose, mat: string, lat0: number, lat1: number, y0: number, y1: number, proud: number, k = 1): void =>
  quadOn(n, mat, [[lat0, y0], [lat1, y0], [lat1, y1], [lat0, y1]], proud, k);

/** A line `w` wide along `pts`, [lat, y] from left to right or bottom to top. */
export function lineOn(n: CabNose, mat: string, pts: readonly Pt[], w: number, proud: number): void {
  for (let i = 0; i + 1 < pts.length; i++) {
    const [a, b] = [pts[i]!, pts[i + 1]!];
    if (Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1])) quadOn(n, mat, [[a[0], a[1] - w / 2], [b[0], b[1] - w / 2], [b[0], b[1] + w / 2], [a[0], a[1] + w / 2]], proud);
    else quadOn(n, mat, [[a[0] - w / 2, a[1]], [a[0] + w / 2, a[1]], [b[0] + w / 2, b[1]], [b[0] - w / 2, b[1]]], proud);
  }
}

/** Lettering centred on `lat`, its foot at `y`, `h` high and `w` wide a letter. */
export function writeOn(n: CabNose, mat: string, s: string, lat: number, y: number, h: number, w: number, proud: number, thick = h * 0.16, both = false): void {
  const gap = w * 0.34;
  const pts = strokeText(s, lat - strokeWidth(s, w, gap) / 2, y, h, w, gap, false, thick);
  n.decal(mat, pts, proud);
  // the strokes' backs, for a name over the middle of a bowed face seen along it
  if (both) n.m.facets(mat, pts.map(([a, b]): Vec3 => { const u = n.uAt(a, b); const [p, q] = [n.at(u, b).p, n.normal(u, b)]; return [p[0] + q[0] * proud, p[1] + q[1] * proud, p[2] + q[2] * proud]; }), [-n.s.e, 0, 0]);
}

/** A round lens in a bevelled rim standing off the skin: the rim, `r` across where it meets the skin, narrows to the lens that closes it. */
export function lensOn(n: CabNose, mat: string, lat: number, y: number, r: number, rim = "lampRim", sides = 12): void {
  const f = n.frameAt(lat, y);
  const [front, foot] = [0.018, 0.03];
  const at = (i: number, rr: number, out: number): Vec3 => {
    const [a, b] = [rr * Math.cos((2 * Math.PI * i) / sides), rr * Math.sin((2 * Math.PI * i) / sides)];
    return [0, 1, 2].map((k) => f.p[k]! + f.n[k]! * out + f.t[k]! * a + f.b[k]! * b) as Vec3;
  };
  const [inner, outer] = [r * 0.8, r * (1 + (0.2 * foot) / front)];
  for (let i = 0; i < sides; i++) {
    const [a, b, c, d] = [at(i, outer, -foot), at(i + 1, outer, -foot), at(i + 1, inner, front), at(i, inner, front)];
    const m = at(i + 0.5, 1, 0);
    n.m.facets(rim, [a, b, c, a, c, d], [m[0] - f.p[0], m[1] - f.p[1], m[2] - f.p[2]]);
  }
  n.m.facets(mat, Array.from({ length: sides - 2 }, (_, i) => [at(0, inner, front), at(i + 1, inner, front), at(i + 2, inner, front)]).flat(), f.n);
}

/** A flat display standing at (lat, y), `w` by `h`: a dark plate and lines of lit text in its plane, each [text, across, foot, height, width a letter]. */
export function displayOn(n: CabNose, lat: number, y: number, w: number, h: number, lines: ReadonlyArray<readonly [string, number, number, number, number]>, proud = 0.012, mat = "sign"): void {
  n.plate(mat, lat, y, boxAt(w, h), proud, 0.05);
  const f = n.frameAt(lat, y);
  for (const [s, a, b, th, tw] of lines) {
    const gap = tw * 0.34;
    const pts = strokeText(s, a - strokeWidth(s, tw, gap) / 2, b, th, tw, gap, false, th * 0.15);
    const ink = pts.map(([p, q]): Vec3 => [0, 1, 2].map((k) => f.p[k]! + f.n[k]! * (proud + 0.004) + f.t[k]! * p + f.b[k]! * q) as Vec3);
    // the strokes' backs too, seen past the plate's edge on
    for (const o of [1, -1]) n.m.facets("signText", ink, [f.n[0] * o, f.n[1] * o, f.n[2] * o]);
  }
}

/** Paint between two heights that vary with the lateral position, over the face and its corners; `half` its greatest |u|. */
export const between = (mat: string, name: string, y: readonly [number, number], lo: (lat: number) => number, hi: (lat: number) => number, half = 4): NoseLayer => ({
  mat, name, where: { ...(half <= 2 ? { face: true } : {}), y }, inside: (q: NoseQuery) => Math.abs(q.u) <= half && q.y >= lo(q.lat) && q.y <= hi(q.lat),
});

/** The top edge of a pane whose upper corners are rounded: `half` its half width, `r` the corner. */
export const roundTop = (top: number, half: number, r: number) => (lat: number): number => {
  const over = Math.abs(lat) - (half - r);
  return over <= 0 ? top : over >= r ? -1 : top - r + Math.sqrt(r * r - over * over);
};

/** One wiper parked on the screen: the arm from its pivot to the blade's middle, the blade from `b0` to `b1`. */
export function parkedWiper(m: MeshBuilder, n: CabNose, pivot: Pt, b0: Pt, b1: Pt): void {
  const at = ([lat, y]: Pt, out: number): [number, number, number] => {
    const f = n.frameAt(lat, y);
    return [f.p[0] + f.n[0] * out, f.p[1] + f.n[1] * out, f.p[2] + f.n[2] * out];
  };
  const mid: Pt = [(b0[0] + b1[0]) / 2, (b0[1] + b1[1]) / 2];
  m.rod("black", at(pivot, 0.01), at(mid, 0.05), 0.014, 4);
  m.rod("black", at(b0, 0.032), at(mid, 0.036), 0.011, 4);
  m.rod("black", at(mid, 0.036), at(b1, 0.032), 0.011, 4);
}

/** A panel laid on side `s`, metres from the nose. */
export function sidePanel(c: CityCtx, group: string, mat: string, s: number, u0: number, u1: number, y0: number, y1: number, proud: number): void {
  c.d.fit(group, c.x((u0 + u1) / 2), () => sideSlab(c.m(), mat, c.frame, s, c.x(u1), c.x(u0), y0, y1, proud));
}

/** Flat paint on side `s`, a rectangle `proud` off the skin (within one straight piece of the section). */
export function sidePaint(c: CityCtx, group: string, mat: string, s: number, u0: number, u1: number, y0: number, y1: number, proud = 0.004): void {
  c.d.fit(group, c.x((u0 + u1) / 2), () => {
    const p = (u: number, y: number): Vec3 => [c.x(u), y, s * (halfWidth(c.frame.section, y) + proud)];
    c.m().facets(mat, [p(u0, y0), p(u1, y0), p(u1, y1), p(u0, y0), p(u1, y1), p(u0, y1)], [0, 0, s]);
  });
}

/** Paint `w` wide on both sides round the wheel arch at `axle` (the world bus kit's, for wheels of radius `r`), from its foot over the crown, reaching the opening's edge. */
export function archBand(c: CityCtx, mat: string, axle: number, r: number, w: number): void {
  const arch = { x: c.x(axle), half: r + 0.12, side: r * 1.25, top: r * 2.17 };
  const rows = archOutline(arch).map(([x, y]): [Pt, Pt] => {
    const [dx, dy] = [x - arch.x, y - arch.side];
    const l = Math.hypot(dx, dy);
    const at = (k: number): Pt => [x + (dx / l) * k, y + (dy / l) * k];
    return [at(0.002), at(w)];
  });
  for (const s of [-1, 1]) c.d.fit("arch bands", arch.x, () => {
    const p = ([x, y]: Pt, out = 0.003): Vec3 => [x, y, s * (halfWidth(c.frame.section, y) + out)];
    const tris: Vec3[] = [];
    for (let i = 0; i + 1 < rows.length; i++) {
      const [[a, b], [d, e]] = [rows[i]!, rows[i + 1]!];
      tris.push(p(a), p(b), p(e), p(a), p(e), p(d));
      // its inner edge let into the skin, closed towards the wheel
      c.m().facets(mat, [p(a), p(d), p(d, -0.01), p(a), p(d, -0.01), p(a, -0.01)], [arch.x - (a[0] + d[0]) / 2, arch.side - (a[1] + d[1]) / 2, 0]);
    }
    c.m().facets(mat, tris, [0, 0, s]);
  });
}

/** The outline of a hatch on side `s`. */
export function hatchLine(c: CityCtx, s: number, u0: number, u1: number, y0: number, y1: number, mat = "seam"): void {
  for (const y of [y0, y1]) sidePaint(c, "hatches", mat, s, u0, u1, y - 0.005, y + 0.005);
  for (const u of [u0, u1]) sidePaint(c, "hatches", mat, s, u - 0.005, u + 0.005, y0 + 0.005, y1 - 0.005);
}

/** Louvres over a panel on side `s`: `n` slats of `mat` on a panel of `back`. */
export function louvres(c: CityCtx, s: number, back: string, mat: string, u0: number, u1: number, y0: number, y1: number, n: number): void {
  sidePanel(c, "side louvres", back, s, u0, u1, y0, y1, 0.026);
  const p = (y1 - y0 - 0.04) / n;
  for (let i = 0; i < n; i++) sidePaint(c, "side louvres", mat, s, u0 + 0.03, u1 - 0.03, y0 + 0.02 + (i + 0.3) * p, y0 + 0.02 + (i + 0.78) * p, 0.031);
}

/**
 * A mirror hung ahead of the front corner on side `s`: two tubes from the corner at height `y`,
 * `from` behind the nose, out to `fwd` ahead of it, and the rounded head under them.
 */
export function hungMirror(c: CityCtx, s: number, o: { y: number; from: number; fwd: number; w: number; h: number; r: number }): void {
  c.d.fit("mirrors", c.nose - o.from, () => {
    const m = c.m();
    const outer = Math.min(c.hw + 0.07, 1.345);
    const [xa, xb] = [c.nose - o.from, c.nose + o.fwd];
    const z = s * (outer - o.w / 2);
    m.scope(s > 0 ? "right" : "left", () => {
      for (const dy of [0, 0.09]) m.rod("frame", [xa, o.y + dy, s * (c.hw - 0.3)], [xb, o.y + dy, z], 0.013, 4);
      m.rod("frame", [xb, o.y - 0.06, z], [xb, o.y + 0.1, z], 0.016, 4);
      const ring: Array<[number, number]> = [];
      const [hz, hy, yc] = [o.w / 2 - o.r, o.h / 2 - o.r, o.y - 0.04 - o.h / 2];
      for (const [cz, cy, a0] of [[hz, hy, 0], [-hz, hy, 90], [-hz, -hy, 180], [hz, -hy, 270]] as const)
        for (let j = 0; j < 3; j++) { const a = ((a0 + 45 * j) * Math.PI) / 180; ring.push([z + cz + o.r * Math.cos(a), yc + cy + o.r * Math.sin(a)]); }
      m.slab("frame", ring.map(([zz, yy]) => [xb + 0.06, yy, zz]), [-0.1, 0, 0]);
      // the glass, a pane within the head's rounded corners
      m.slab("glass", [1, 4, 7, 10].map((i): Vec3 => [xb - 0.046, yc + (ring[i]![1] - yc) * 0.94, z + (ring[i]![0] - z) * 0.94]), [0.02, 0, 0]);
    });
  });
}
