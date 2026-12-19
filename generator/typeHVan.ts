// The Citroen Type H's corrugated van shell (docs/models/world-trucks.md), a van
// cab of the world truck kit chosen by `vanShell: "typeH"` on its CabSpec: the
// snub nose (the upright grille shell with its chevrons, the bonnet's raked
// cheeks with their ribs and round head lamps, the wings flaring round the front
// wheels), the one-piece windscreen under the roof's brow and the cab roof's
// dome, the rear-hinged (suicide) cab doors, the horizontally ribbed lower sides
// under the belt crease, the smooth upper panels, the sliding door on the right,
// the top-hinged tailgate over the two ribbed rear doors, the low floor.
//
// Measured on assets/citroen-h-van/photo-citroen-h-van-2.jpg (side-on, 247 px/m
// from the published 2.53 m wheelbase) and the front three-quarter photographs;
// lengths below are `u`, metres back from the front bumper (the kit's nose, u 0).

import type { Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { plate, arc } from "./vehicleParts.ts";
import { axleY, sweepR, type CabPlace, type CabResult, type CabSpec, type Kit } from "./truckKit.ts";

/** One level of the shell: height, the front face's u and half width, the corner's depth back to the full width, its roundness (0 a straight cheek, 1 a quarter ellipse), the rear's u. */
interface HLevel { y: number; uf: number; hf: number; d: number; bulge: number; hw: number; ur: number }

const HW = 0.995;
/** Body heights (m above the road): the sill, the belt crease, the roof. */
const SILL = 0.28;
const BELT = 1.34;
const ROOF = 2.22;
/** u of the rear wall. */
const REAR = 4.18;

/** The plan ring of a level, wound like truckKit's planRing: front (-z) round the -z side, the rear, the +z side, back to the front. */
function hRing(l: HLevel, ox: number, n = 4): Ring {
  const xf = ox - l.uf;
  const xr = ox - l.ur;
  const rr = 0.07;
  const front = (t: number): [number, number] => {
    // straight cheek and quarter ellipse, blended by the level's roundness
    const a = (t * Math.PI) / 2;
    const sx = l.d * t;
    const sz = (l.hw - l.hf) * t;
    const ex = l.d * (1 - Math.cos(a));
    const ez = (l.hw - l.hf) * Math.sin(a);
    return [xf - (sx + (ex - sx) * l.bulge), l.hf + (sz + (ez - sz) * l.bulge)];
  };
  const pts: Ring = [];
  for (let i = 0; i <= n; i++) { const [x, z] = front(i / n); pts.push([x, -z]); }
  for (let i = 0; i <= 2; i++) { const a = Math.PI / 2 + (i / 2) * (Math.PI / 2); pts.push([xr + rr + rr * Math.cos(a), -(l.hw - rr) - rr * Math.sin(a)]); }
  for (let i = 0; i <= 2; i++) { const a = Math.PI + (i / 2) * (Math.PI / 2); pts.push([xr + rr + rr * Math.cos(a), l.hw - rr - rr * Math.sin(a)]); }
  for (let i = n; i >= 0; i--) { const [x, z] = front(i / n); pts.push([x, z]); }
  return pts;
}

/** Linear between the levels at height y. */
function lv(L: readonly HLevel[], y: number, f: (l: HLevel) => number): number {
  for (let i = 0; i + 1 < L.length; i++) {
    const a = L[i]!;
    const b = L[i + 1]!;
    if (y <= b.y || i + 2 === L.length) return f(a) + ((f(b) - f(a)) * (y - a.y)) / (b.y - a.y);
  }
  return f(L[0]!);
}

/** A lofted closed shell over the levels. */
function loftShell(k: Kit, mat: string, L: readonly HLevel[], ox: number): void {
  k.m.cap(mat, hRing(L[0]!, ox), L[0]!.y, false);
  for (let i = 0; i + 1 < L.length; i++) k.m.loft(mat, hRing(L[i]!, ox), L[i]!.y, hRing(L[i + 1]!, ox), L[i + 1]!.y, i + 2 === L.length);
}

/** A rounded rectangle (u0..u1 along, v0..v1 up) with corners cut by c, as (a, b) points. */
function roundRect(a0: number, a1: number, b0: number, b1: number, c: number): Array<[number, number]> {
  return [[a0 + c, b0], [a1 - c, b0], [a1, b0 + c], [a1, b1 - c], [a1 - c, b1], [a0 + c, b1], [a0, b1 - c], [a0, b0 + c]];
}

/** The Citroen Type H's shell, nose to tail; see the file's head. */
export function typeHVanCab(k: Kit, c: CabSpec, p: CabPlace, rearAxle: number | null): CabResult {
  const ox = p.ox;
  const X = (u: number): number => ox - u;
  const ay = axleY(p.r);
  const R = sweepR(p.r, p.w);
  const archTop = ay + R;
  const bottom = archTop + 0.02;
  const [s0, s1] = c.screen;
  // the shell from the wings' top up: the raked cheeks to the bonnet's top, the windscreen, the brow, the cab roof's dome
  const L: HLevel[] = [
    { y: bottom, uf: 0.16, hf: 0.36, d: 0.24, bulge: 0, hw: HW, ur: REAR },
    { y: BELT, uf: 0.16, hf: 0.36, d: 0.40, bulge: 0, hw: HW, ur: REAR },
    { y: s0, uf: 0.56, hf: 0.9, d: 0.06, bulge: 1, hw: HW, ur: REAR },
    { y: s1, uf: 0.70, hf: 0.9, d: 0.06, bulge: 1, hw: HW, ur: REAR },
    { y: 1.97, uf: 0.66, hf: 0.82, d: 0.14, bulge: 1, hw: HW, ur: REAR },
    { y: 2.08, uf: 0.79, hf: 0.62, d: 0.36, bulge: 1, hw: HW - 0.012, ur: REAR + 0.005 },
    { y: 2.17, uf: 1.0, hf: 0.46, d: 0.5, bulge: 1, hw: HW - 0.06, ur: REAR - 0.04 },
    { y: ROOF, uf: 1.3, hf: 0.3, d: 0.5, bulge: 1, hw: HW - 0.16, ur: REAR - 0.12 },
  ];
  k.m.scope("shell", () => loftShell(k, "cab", L, ox));
  k.keep("cab", X(REAR), X(0.62), bottom, ROOF, -HW, HW);
  const shellBox = k.boxes.length - 1;
  k.keep("cab", X(0.58), X(0.16), bottom, BELT, -0.9, 0.9, 28);
  // the wings and the apron below the cheeks, ahead of the front arch: their front corners rounded
  const frontArch = p.wheelX + R + 0.03;
  const uArch = ox - frontArch;
  const W: HLevel[] = [
    { y: SILL + 0.02, uf: 0.2, hf: 0.36, d: 0.24, bulge: 0.8, hw: HW + 0.02, ur: uArch },
    { y: bottom + 0.02, uf: 0.18, hf: 0.36, d: 0.24, bulge: 0.8, hw: HW + 0.03, ur: uArch },
  ];
  k.m.scope("wings", () => loftShell(k, "cab", W, ox));
  k.keep("cab", frontArch, X(0.18), SILL, bottom + 0.02, -HW, HW, 25);
  // the sill between the arches and behind the rear one
  const rearX = rearAxle ?? X(3.63);
  const rearArch0 = rearX + R + 0.05;
  const rearArch1 = rearX - R - 0.05;
  k.m.scope("sills", () => {
    k.mass("cab", rearArch0, p.wheelX - R - 0.03, SILL, bottom + 0.005, -HW, HW, 25);
    k.mass("cab", X(REAR), rearArch1, SILL, bottom + 0.005, -HW, HW, 25);
    // the wheelhouses' and the engine's dark mass behind the arches: no see-through under the body
    k.blk("chassis", p.wheelX - R - 0.05, frontArch + 0.02, SILL + 0.04, bottom + 0.01, -0.4, 0.4);
    k.blk("chassis", rearArch1 - 0.02, rearArch0 + 0.02, SILL + 0.04, bottom + 0.01, -0.66, 0.66);
  });
  // the arches' lips: the front wing flaring out over the wheel, the rear arch's rim
  k.m.scope("arches", () => {
    for (const s of [-1, 1]) {
      const [z0, z1] = s > 0 ? [HW - 0.3, HW + 0.045] : [-HW - 0.045, -HW + 0.3];
      const d = Math.PI / 180;
      plate(k.m, "cab", arc(p.wheelX, ay, R + 0.085, 0, 180 * d, 9), arc(p.wheelX, ay, R + 0.035, 0, 180 * d, 9), z0, z1);
      const [r0, r1] = s > 0 ? [HW - 0.2, HW + 0.02] : [-HW - 0.02, -HW + 0.2];
      plate(k.m, "cab", arc(rearX, ay, R + 0.12, 0, 180 * d, 9), arc(rearX, ay, R + 0.055, 0, 180 * d, 9), r0, r1);
    }
  });

  // ---- the face
  k.m.scope("grille shell", () => {
    k.blk("cab", X(0.22), X(0.13), 0.44, 1.352, -0.37, 0.37);
    k.keep("cab", X(0.22), X(0.13), 0.44, 1.35, -0.37, 0.37, 26);
    const xs = X(0.13);
    const face = (mat: string, z0: number, z1: number, y0: number, y1: number, proud: number): void => k.endPanel(mat, 1, xs, z0, z1, y0, y1, proud, 0.02);
    face("grille", -0.29, 0.29, 0.6, 1.2, 0.006);
    for (let i = 0; i < 12; i++) {
      const y = 0.625 + i * 0.047;
      face("cab", -0.27, 0.27, y, y + 0.02, 0.014);
    }
    face("cab", -0.035, 0.035, 0.6, 1.2, 0.022);
    // the double chevron, pointing up, on the centre bar
    for (const ya of [1.17, 1.04]) for (const s of [-1, 1]) {
      const x = xs + 0.03;
      k.slab("chrome", [[x, ya, 0], [x, ya - 0.22, s * 0.105], [x, ya - 0.26, s * 0.105], [x, ya - 0.045, 0]], [-0.02, 0, 0]);
    }
    face("grille", -0.31, -0.04, 1.25, 1.31, 0.006);
    face("grille", 0.04, 0.31, 1.25, 1.31, 0.006);
    face("plate", -0.2, 0.2, 0.47, 0.57, 0.008);
    for (const s of [-1, 1]) face("lampHead", ...(s > 0 ? [0.28, 0.34] as [number, number] : [-0.34, -0.28] as [number, number]), 0.47, 0.58, 0.008);
  });
  // the cheeks: horizontal ribs, two vents along the top, the round head lamp in the middle
  k.m.scope("cheeks", () => {
    const y0 = L[0]!.y;
    const dAt = (y: number): number => lv(L.slice(0, 2), Math.min(Math.max(y, y0), BELT), (l) => l.d);
    /** A point on the cheek at height y, t from its front edge (0) to the side (1), `off` out of it. */
    const on = (s: number, y: number, t: number, off: number): Vec3 => {
      const d = dAt(y);
      const dz = HW - 0.36;
      const len = Math.hypot(d, dz);
      return [X(0.16 + d * t) + (off * dz) / len, y, s * (0.36 + dz * t + (off * d) / len)];
    };
    const strip = (mat: string, s: number, ya: number, yb: number, t0: number, t1: number, proud: number): void => {
      k.slab(mat, [on(s, ya, t0, proud), on(s, ya, t1, proud), on(s, yb, t1, proud), on(s, yb, t0, proud)], [0, 0, 0].map((_, i) => (on(s, ya, 0.5, -0.02)[i]! - on(s, ya, 0.5, 0)[i]!)) as Vec3);
    };
    for (const s of [-1, 1]) {
      for (let y = y0 + 0.07; y < 1.22; y += 0.048) strip("cab", s, y, y + 0.022, 0.05, 0.95, 0.011);
      strip("grille", s, 1.26, 1.31, 0.08, 0.46, 0.006);
      strip("grille", s, 1.26, 1.31, 0.54, 0.92, 0.006);
      // the head lamp: its bucket standing forward of the cheek, the lens
      const yl = 1.04;
      const zl = s * 0.63;
      const ul = 0.16 + dAt(yl) * ((0.63 - 0.36) / (HW - 0.36));
      k.cylX("chrome", X(ul + 0.1), X(ul - 0.1), yl, zl, 0.098, 12);
      k.cylX("lampHead", X(ul - 0.1) - 0.01, X(ul - 0.1) + 0.012, yl, zl, 0.082, 12);
      // the stone guard on the wing ahead of the front arch
      const gz = (y: number): number => s * (lv(W, y, (l) => l.hw) + 0.006);
      const gu0 = 0.46;
      const gu1 = ox - (p.wheelX + R + 0.1);
      k.slab("steel", [[X(gu0), 0.34, gz(0.34)], [X(gu1), 0.34, gz(0.34)], [X(gu1), 0.5, gz(0.5)], [X(gu0), 0.5, gz(0.5)]], [0, 0, -s * 0.02]);
      // the indicator low on the wing's front
      k.cylX("lampAmber", X(0.26), X(0.18), 0.56, s * 0.62, 0.042, 8);
    }
  });
  // the bumper: a bar on brackets, its ends turned back
  k.m.scope("bumper", () => {
    k.rod("steel", [X(0.04), 0.36, -0.84], [X(0.04), 0.36, 0.84], 0.035, 8);
    for (const s of [-1, 1]) {
      k.rod("steel", [X(0.04), 0.36, s * 0.84], [X(0.16), 0.36, s * 0.95], 0.035, 8);
      k.rod("steel", [X(0.06), 0.36, s * 0.42], [X(0.22), 0.38, s * 0.42], 0.025, 6);
    }
    k.keep("steel", X(0.1), X(0.0), 0.33, 0.39, -0.9, 0.9, 10);
  });
  // the windscreen in its rubber, the wipers parked up from the scuttle
  const screenX = (y: number): number => X(lv(L, y, (l) => l.uf));
  const onScreen = (pts: Array<[number, number]>, proud: number): Vec3[] => pts.map(([z, y]): Vec3 => [screenX(y) + proud, y, z]);
  k.m.scope("windscreen", () => {
    k.slab("trim", onScreen(roundRect(-0.81, 0.81, s0 + 0.025, s1 - 0.01, 0.06), 0.006), [-0.02, 0, 0]);
    k.slab("glass", onScreen(roundRect(-0.77, 0.77, s0 + 0.05, s1 - 0.04, 0.05), 0.012), [-0.02, 0, 0]);
    for (const z of [-0.5, 0.2]) k.rod("trim", [screenX(s0 + 0.08) + 0.022, s0 + 0.08, z], [screenX(s0 + 0.38) + 0.022, s0 + 0.38, z + 0.2], 0.009, 4);
  });
  k.lastShell = shellBox;
  k.pane("front", [screenX(s0 + 0.05), screenX(s1 - 0.04)], [s0 + 0.05, s1 - 0.04], [-0.77, 0.77]);

  // ---- the sides
  /** The door's front edge (the cheek's back edge carried up to the roof): u at height y. */
  const doorEdge = (y: number): number => 0.4 + ((y - 0.7) / 1.18) * 0.4;
  const side = (mat: string, s: number, pts: Array<[number, number]>, proud: number, depth = 0.02): void =>
    k.slab(mat, pts.map(([u, y]): Vec3 => [X(u), y, s * (HW + proud)]), [0, 0, -s * depth]);
  const rib = (s: number, u0: number, u1: number, y: number, h = 0.026, proud = 0.012): void => {
    const z0 = s * (HW - 0.01);
    const z1 = s * (HW + proud);
    k.m.sweep("cab", "x", [[z0, y], [z1, y + 0.006], [z1, y + h - 0.006], [z0, y + h]], X(u1), [[z0, y], [z1, y + 0.006], [z1, y + h - 0.006], [z0, y + h]], X(u0));
  };
  const seamV = (s: number, u: number, y0: number, y1: number): void => side("seam", s, [[u - 0.007, y0], [u + 0.007, y0], [u + 0.007, y1], [u - 0.007, y1]], 0.005);
  const seamH = (s: number, u0: number, u1: number, y: number): void => side("seam", s, [[u0, y - 0.007], [u1, y - 0.007], [u1, y + 0.007], [u0, y + 0.007]], 0.005);
  const archU = ox - p.wheelX;
  const rearU = ox - rearX;
  const archR = R + 0.09;
  k.m.scope("sides", () => {
    for (const s of [-1, 1]) {
      // the cab door: hinged at its rear (B-pillar) edge, its window with rounded corners, ribs below
      const wy0 = s0 + 0.05;
      const wy1 = s1 - 0.06;
      const wu1 = 1.44;
      side("glass", s, [[doorEdge(wy0) + 0.1, wy0], [wu1 - 0.04, wy0], [wu1, wy0 + 0.04], [wu1, wy1 - 0.04], [wu1 - 0.04, wy1], [doorEdge(wy1) + 0.12, wy1], [doorEdge(wy1 - 0.04) + 0.08, wy1 - 0.04], [doorEdge(wy0 + 0.04) + 0.08, wy0 + 0.04]], 0.008);
      if (s > 0) k.pane("side", [X(wu1), X(doorEdge(wy0) + 0.1)], [wy0, wy1], [-HW, HW], 20);
      // the door's outline: the raked front edge, the B-pillar, the gutter, the bottom over the wing
      const e0 = doorEdge(0.7);
      const e1 = doorEdge(1.9);
      side("seam", s, [[e0, 0.7], [e0 + 0.014, 0.7], [e1 + 0.014, 1.9], [e1, 1.9]], 0.005);
      seamV(s, 1.5, bottom + 0.03, 1.9);
      seamH(s, e0, archU - archR + 0.02, 0.7);
      for (let y = 0.74; y < 1.3; y += 0.066) {
        const u0 = doorEdge(y + 0.03) + 0.05;
        const u1 = y + 0.026 < bottom + 0.06 ? archU - archR - 0.02 : 1.47;
        if (u1 > u0 + 0.1) rib(s, u0, u1, y);
      }
      // the handle at the door's front, the hinges at its rear
      side("chrome", s, [[doorEdge(1.3) + 0.08, 1.28], [doorEdge(1.3) + 0.2, 1.28], [doorEdge(1.3) + 0.2, 1.31], [doorEdge(1.3) + 0.08, 1.31]], 0.02, 0.036);
      for (const y of [1.0, 1.6]) side("trim", s, [[1.45, y], [1.49, y], [1.49, y + 0.07], [1.45, y + 0.07]], 0.015, 0.03);
      // the body: the belt crease, the gutter under the roof's edge, the seam between the ribbed panels
      rib(s, 1.52, REAR - 0.03, 1.3, 0.06, 0.02);
      rib(s, doorEdge(1.9) + 0.04, REAR - 0.03, 1.945, 0.03, 0.016);
      // the sliding door on the right (the kerb side): ribbed from the sill to the gutter
      const slide = s > 0;
      const bu0 = slide ? 2.34 : 1.53;
      if (slide) {
        seamV(s, 1.545, SILL + 0.03, 1.92);
        seamV(s, 2.33, SILL + 0.03, 1.92);
        for (let y = 0.36; y < 1.88; y += 0.066) if (y + 0.026 < 1.28 || y > 1.38) rib(s, y + 0.026 < bottom + 0.06 ? archU + archR + 0.02 : 1.56, 2.3, y);
        side("chrome", s, [[2.2, 1.16], [2.28, 1.16], [2.28, 1.19], [2.2, 1.19]], 0.02, 0.036);
      }
      // the smooth upper panel
      side("cab", s, [[bu0 + 0.08, 1.42], [REAR - 0.08, 1.42], [REAR - 0.08, 1.9], [bu0 + 0.08, 1.9]], 0.006);
      // the ribs under the belt: the upper row over the whole side, the lower row between the arches and behind
      for (let y = 0.96; y < 1.26; y += 0.066) rib(s, bu0, REAR - 0.05, y);
      seamH(s, bu0, REAR - 0.02, 0.91);
      for (let y = 0.36; y < 0.86; y += 0.066) {
        if (y + 0.026 < bottom + 0.06) {
          rib(s, Math.max(bu0, archU + archR + 0.02), rearU - archR - 0.02, y);
          if (REAR - 0.04 > rearU + archR + 0.12) rib(s, rearU + archR + 0.02, REAR - 0.04, y);
        } else rib(s, bu0, REAR - 0.05, y);
      }
      if (!slide) for (const u of [2.47, 3.17]) seamV(s, u, SILL + 0.03, 0.9);
      // the mirror on its arm at the windscreen's corner
      const mu = doorEdge(1.78) + 0.06;
      k.rod("chrome", [X(mu), 1.76, s * (HW - 0.01)], [X(mu - 0.06), 1.8, s * (HW + 0.16)], 0.014, 5);
      k.blk("chrome", X(mu - 0.04), X(mu - 0.08), 1.68, 1.88, ...(s > 0 ? [HW + 0.13, HW + 0.27] as [number, number] : [-HW - 0.27, -HW - 0.13] as [number, number]));
      k.blk("glass", X(mu - 0.02), X(mu - 0.04) + 0.001, 1.695, 1.865, ...(s > 0 ? [HW + 0.145, HW + 0.255] as [number, number] : [-HW - 0.255, -HW - 0.145] as [number, number]));
    }
  });

  // ---- the rear: the tailgate over the two ribbed doors, the corner pillars
  k.m.scope("rear", () => {
    const xb = X(REAR);
    const back = (mat: string, z0: number, z1: number, y0: number, y1: number, proud: number): void => k.endPanel(mat, -1, xb, z0, z1, y0, y1, proud, 0.016);
    for (const z of [-0.8, 0.8]) back("seam", z - 0.007, z + 0.007, 0.56, 1.95, 0.005);
    back("seam", -0.007, 0.007, 0.56, 1.38, 0.005);
    back("seam", -0.8, 0.8, 1.393, 1.407, 0.005);
    back("seam", -0.8, 0.8, 1.943, 1.957, 0.005);
    for (let y = 0.6; y < 1.33; y += 0.066) for (const [z0, z1] of [[-0.76, -0.04], [0.04, 0.76]] as Array<[number, number]>) {
      const x0 = xb + 0.01;
      const x1 = xb - 0.012;
      k.m.sweep("cab", "z", [[x0, y], [x1, y + 0.006], [x1, y + 0.02], [x0, y + 0.026]], z0, [[x0, y], [x1, y + 0.006], [x1, y + 0.02], [x0, y + 0.026]], z1);
    }
    back("chrome", 0.08, 0.2, 1.0, 1.03, 0.02);
    back("chrome", -0.3, 0.3, 1.8, 1.83, 0.015);
  });
  return { back: X(REAR), top: ROOF, hw: HW, front: X(0), steps: X(REAR), roof: X(1.3) };
}
