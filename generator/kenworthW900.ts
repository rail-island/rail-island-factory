// The two trailers of the Kenworth W900L (its tractor: kenworthW900Cab.ts; docs/models/world-trucks-detail.md,
// "Kenworth W900"): a US 53 ft dry van (sheet and post, skirts) and a petroleum tank (elliptical aluminium
// barrel, walkway, rollover rails, side rails, hose tubes, valve cabinet), drawn through the kit's
// BodySpec.bespokeBody on the photographs in assets/kenworth-w900/ (SOURCES.md). Metres; u back from the
// trailer's front, x = ox - u.

import { ngon, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { axleY, ord, type BodySpec, type Kit } from "./truckKit.ts";
import type { BodyPlace } from "./truckBodies.ts";

// ---------------------------------------------------------------------------
// the trailers

/** A flat marking on side `s` of the plane |z| = zs, one-sided, `proud` off it. */
function flat(k: Kit, mat: string, s: number, zs: number, x0: number, x1: number, y0: number, y1: number, proud: number): void {
  const z = s * (zs + proud);
  k.m.facets(mat, [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y0, z], [x1, y1, z], [x0, y1, z]], [0, 0, s]);
}

/** What both trailers stand on: the wheels' rims and hubs over the kit's discs, the springs, the flaps, the legs' braces. */
function trailerGear(k: Kit, b: BodySpec, p: BodyPlace): void {
  const { r, w } = p.g;
  const ay = axleY(r);
  const length = b.kind === "tank" ? 12.8 : b.to;
  // the tandem of worldTruckPresets.ts usSemi: the last axle 1.4 m ahead of the rear, 1.25 m apart
  const axles = [p.ox - (length - 1.4), p.ox - (length - 2.65)];
  k.m.scope("trailer gear", () => {
    for (const s of [-1, 1]) {
      for (const x of axles) {
        // the rim's lip round a shaded dish, the hub's drum
        const n = 12;
        for (let j = 0; j < n; j++) {
          const pt = (q: number, d: number, e: number): Vec3 => [x + q * r * Math.cos((e * 2 * Math.PI) / n), ay + q * r * Math.sin((e * 2 * Math.PI) / n), s * (1.25 + d)];
          k.m.facets("alloy", [pt(0.63, 0.004, j), pt(0.63, 0.004, j + 1), pt(0.59, 0.034, j + 1), pt(0.63, 0.004, j), pt(0.59, 0.034, j + 1), pt(0.59, 0.034, j)], [0, 0, s]);
          k.m.facets("trim", [pt(0.59, 0.034, j), pt(0.59, 0.034, j + 1), pt(0.46, 0.016, j + 1), pt(0.59, 0.034, j), pt(0.46, 0.016, j + 1), pt(0.46, 0.016, j)], [0, 0, s]);
        }
        const drum = ngon(8, r * 0.28, Math.PI / 8, x, ay);
        const zd = ord(s * 1.255, s * 1.31);
        k.m.sweep("alloy", "z", drum, zd[0], drum, zd[1], false);
        k.m.facets("alloy", drum.slice(1, -1).flatMap((_, i): Vec3[] => [drum[0]!, drum[i + 1]!, drum[i + 2]!].map((q): Vec3 => [q[0], q[1], s * 1.31])), [0, 0, s]);
        k.blk("chassis", x + 0.5, x + 0.62, 0.62, 1.0, ...ord(s * 0.42, s * 0.52));
        k.blk("chassis", x - 0.45, x + 0.58, ay + 0.05, ay + 0.13, ...ord(s * 0.43, s * 0.51));
      }
      // the slider's rail over both axles, the flap behind the last
      k.blk("chassis", axles[0]! - 0.75, axles[1]! + 0.95, 0.98, 1.14, ...ord(s * 0.4, s * 0.52));
      k.blk("rubber", axles[0]! - r - 0.13, axles[0]! - r - 0.11, 0.2, 1.05, ...ord(s * (1.25 - 2 * w - 0.03), s * 1.24));
      k.rod("chassis", [p.ox - 3.24, 0.42, s * 0.88], [p.ox - 4.0, p.under ?? b.floor, s * 0.45], 0.03, 4);
    }
    k.blk("chassis", p.ox - 3.24, p.ox - 3.16, 0.75, 0.83, -0.86, 0.86);
  });
}

const bodyX = (b: BodySpec, p: BodyPlace): [number, number] => [p.ox - b.to, p.ox - b.from];

/** The 53 ft dry van: aluminium sheet and post sides, rails, the front wall, the rear doors, the skirts, the lamps. */
export function w900DryVan(k: Kit, b: BodySpec, p: BodyPlace): void {
  const [x0, x1] = bodyX(b, p);
  const hw = b.hw ?? 1.29;
  const { floor, top } = b;
  k.mass("body", x0, x1, floor, top, -hw, hw);
  for (const s of [-1, 1]) {
    // the bottom rail with its DOT tape, the top rail, the logistic posts
    k.sidePanel("body2", s, hw, x0 + 0.004, x1 - 0.004, floor + 0.004, floor + 0.22, 0.014);
    k.sidePanel("body2", s, hw, x0 + 0.004, x1 - 0.004, top - 0.09, top - 0.004, 0.014);
    const n = Math.round((x1 - x0) / 0.61);
    for (let i = 1; i < n; i++) {
      const x = x0 + ((x1 - x0) * i) / n;
      k.sidePanel("body2", s, hw, x - 0.022, x + 0.022, floor + 0.22, top - 0.09, 0.008, 0.02);
      if (i % 2 === 0) flat(k, i % 4 === 0 ? "reflector" : "plate", s, hw, x - 0.2, x + 0.2, floor + 0.07, floor + 0.13, 0.02);
    }
    for (const [a, c] of [[x0 + 0.004, x0 + 0.1], [x1 - 0.1, x1 - 0.004]] as const) k.sidePanel("body2", s, hw, a, c, floor + 0.22, top - 0.09, 0.016);
    // the amber side markers along the bottom rail, the red one at the rear
    for (const f of [0.02, 0.5, 0.98]) {
      const x = x0 + 0.15 + (x1 - x0 - 0.3) * f;
      k.sidePanel(f < 0.1 ? "lampTail" : "marker", s, hw, x - 0.05, x + 0.05, floor + 0.14, floor + 0.2, 0.03, 0.02);
    }
    // the aero skirt from behind the landing gear to the axles
    const legs = p.ox - 3.2;
    const ax0 = p.ox - (b.to - 2.6) + 0.6;
    if (legs - ax0 > 2) k.sidePanel("body2", s, hw - 0.06, ax0, legs - 0.3, 0.42, floor - 0.02, 0.0, 0.025);
  }
  // the front wall's corner caps and its rail, the clearance lamps on top
  k.endPanel("body2", 1, x1, -hw + 0.004, hw - 0.004, top - 0.12, top - 0.004, 0.012);
  k.endPanel("body2", 1, x1, -hw + 0.004, hw - 0.004, floor + 0.004, floor + 0.16, 0.012);
  for (const s of [-1, 1]) k.endPanel("body2", 1, x1, ...ord(s * (hw - 0.1), s * (hw - 0.004)), floor + 0.16, top - 0.12, 0.012);
  for (const z of [-1.1, 1.1]) k.endPanel("marker", 1, x1, z - 0.05, z + 0.05, top - 0.1, top - 0.03, 0.02);
  // the rear frame, the two doors with their hinges and four locking bars, the lamps
  k.endPanel("body2", -1, x0, -hw + 0.004, hw - 0.004, top - 0.16, top - 0.004, 0.012);
  for (const s of [-1, 1]) k.endPanel("body2", -1, x0, ...ord(s * (hw - 0.09), s * (hw - 0.004)), floor + 0.004, top - 0.16, 0.012);
  k.endPanel("seam", -1, x0, -0.012, 0.012, floor + 0.05, top - 0.18, 0.01, 0.02);
  for (const z of [-0.85, -0.3, 0.3, 0.85]) k.endPanel("steel", -1, x0, z - 0.02, z + 0.02, floor + 0.1, top - 0.2, 0.016, 0.02);
  for (const s of [-1, 1]) for (const y of [floor + 0.4, (floor + top) / 2, top - 0.45]) k.endPanel("steel", -1, x0, ...ord(s * (hw - 0.2), s * (hw - 0.09)), y, y + 0.08, 0.018, 0.02);
  for (const z of [-0.9, -0.45, 0, 0.45, 0.9]) k.endPanel("lampTail", -1, x0, z - 0.04, z + 0.04, top - 0.12, top - 0.05, 0.022, 0.02);
  // the front corners' polished posts
  for (const s of [-1, 1]) k.cylY("alloy", x1 - 0.05, s * (hw - 0.05), floor + 0.02, top - 0.02, 0.07, 8);
  trailerGear(k, b, p);
  // the rear underride guard's posts from the kit's bar up to the floor
  for (const s of [-1, 1]) k.blk("chassis", x0 + 0.03, x0 + 0.13, 0.6, floor - 0.004, ...ord(s * 0.4, s * 0.5));
}

/** The petroleum tank: an elliptical aluminium barrel with dished heads, the walkway, rails, hose tubes and the valve cabinet. */
export function w900Tank(k: Kit, b: BodySpec, p: BodyPlace): void {
  const [x0, x1] = bodyX(b, p);
  const ry = (b.top - b.floor) / 2;
  const rz = Math.min(b.hw ?? 1.22, 1.22);
  const yc = b.floor + ry;
  const N = 20;
  const ring = (f: number, g = f): Ring => ngon(N, 1, Math.PI / N).map(([a, c]) => [a * rz * f, yc + c * ry * g]);
  const head = 0.32;
  k.m.sweep("body", "x", ring(1), x0 + head, ring(1), x1 - head, false);
  k.m.sweep("body", "x", ring(0.97), x0 + head * 0.35, ring(1), x0 + head, false);
  k.m.sweep("body", "x", ring(0.8), x0 + 0.03, ring(0.97), x0 + head * 0.35, false);
  k.m.sweep("body", "x", ring(0.5), x0, ring(0.8), x0 + 0.03);
  k.m.sweep("body", "x", ring(1), x1 - head, ring(0.97), x1 - head * 0.35, false);
  k.m.sweep("body", "x", ring(0.97), x1 - head * 0.35, ring(0.8), x1 - 0.03, false);
  k.m.sweep("body", "x", ring(0.8), x1 - 0.03, ring(0.5), x1);
  // the low detail: the barrel as a full-width middle and narrower bands above and below it
  k.keep("body", x0, x1, yc - ry * 0.6, yc + ry * 0.6, -rz, rz);
  k.keep("body", x0 + 0.1, x1 - 0.1, b.floor, yc - ry * 0.6 + 0.02, -rz * 0.72, rz * 0.72);
  k.keep("body", x0 + 0.1, x1 - 0.1, yc + ry * 0.6 - 0.02, b.top, -rz * 0.72, rz * 0.72);
  // the girth seams between the compartments
  const comps = 4;
  for (let i = 1; i < comps; i++) {
    const x = x0 + head + ((x1 - x0 - 2 * head) * i) / comps;
    k.m.sweep("alloy", "x", ring(1.008), x - 0.03, ring(1.008), x + 0.03, false);
  }
  // on top: the walkway's grating, a manhole per compartment, the rollover rails either side
  const yt = b.top;
  k.blk("steel", x0 + 0.6, x1 - 0.6, yt - 0.03, yt + 0.03, -0.24, 0.24);
  for (let i = 0; i < comps; i++) {
    const x = x0 + head + ((x1 - x0 - 2 * head) * (i + 0.5)) / comps;
    k.m.prism("alloy", ngon(10, 0.27, Math.PI / 10, x, 0), yt - 0.02, yt + 0.11);
  }
  for (const s of [-1, 1]) {
    const z = s * 0.42;
    const y = yt - ry * (1 - Math.sqrt(Math.max(0, 1 - (0.42 / rz) ** 2)));
    // (the coaming both photographed tanks carry: tall plates leaning in, closed at their ends)
    k.slab("body", [[x0 + 0.9, y - 0.03, z], [x1 - 0.7, y - 0.03, z], [x1 - 0.9, yt + 0.22, z - s * 0.05], [x0 + 1.1, yt + 0.22, z - s * 0.05]], [0, 0, -s * 0.03]);
  }
  for (const x of [x0 + 1.12, x1 - 0.95]) k.blk("body", x - 0.02, x + 0.02, yt - 0.04, yt + 0.21, -0.36, 0.36);
  // the fold-down hand rail at the front ladder, the ladder on the rear head
  for (const s of [-1, 1]) k.rod("steel", [x1 - 0.6, yt - 0.05, s * 0.2], [x1 - 0.6, yt + 0.62, s * 0.2], 0.02, 4);
  k.m.rod("steel", [x1 - 0.6, yt + 0.62, -0.2], [x1 - 0.6, yt + 0.62, 0.2], 0.02, 4, false);
  for (const s of [-1, 1]) k.rod("steel", [x0 - 0.06, b.floor + 0.2, s * 0.2], [x0 + 0.12, yt - 0.1, s * 0.2], 0.022, 4);
  for (let i = 1; i < 6; i++) {
    const f = i / 6;
    const x = x0 - 0.06 + 0.18 * f;
    const y = b.floor + 0.2 + (yt - 0.3 - b.floor) * f;
    k.m.rod("steel", [x, y, -0.2], [x, y, 0.2], 0.015, 4, false);
  }
  // the side rails along the barrel's lower edge, their red and white tape
  const yr = yc - ry * 0.62;
  const zr = rz * Math.sqrt(1 - 0.62 * 0.62) + 0.03;
  for (const s of [-1, 1]) {
    k.blk("steel", x0 + 0.4, x1 - 0.3, yr - 0.06, yr + 0.06, ...ord(s * (zr - 0.12), s * zr));
    k.keep("steel", x0 + 0.4, x1 - 0.3, yr - 0.06, yr + 0.06, ...ord(s * (zr - 0.12), s * zr), 10);
    const nn = Math.floor((x1 - x0 - 0.8) / 0.6);
    for (let i = 0; i < nn; i++) {
      const x = x0 + 0.45 + i * 0.6;
      flat(k, i % 2 ? "reflector" : "plate", s, zr, x, x + 0.3, yr - 0.045, yr + 0.045, 0.006);
    }
    // the brackets from the rail up into the barrel
    for (const f of [0.15, 0.5, 0.85]) {
      const x = x0 + (x1 - x0) * f;
      k.blk("steel", x - 0.05, x + 0.05, yr, yr + 0.22, ...ord(s * (zr - 0.3), s * (zr - 0.05)));
    }
  }
  // the belly: the product lines' manifold and its valves between the saddle and the axles
  k.blk("steel", x0 + 2.9, x1 - 3.2, b.floor - 0.2, b.floor + 0.12, -0.3, 0.3);
  for (let i = 0; i < comps; i++) {
    const x = x0 + head + ((x1 - x0 - 2 * head) * (i + 0.5)) / comps;
    if (x > x0 + 2.9 && x < x1 - 3.2) k.cylY("trim", x, 0, b.floor - 0.35, b.floor - 0.18, 0.1, 8);
  }
  // the hose tubes under the rail, the valve cabinet on the left between them and the axles
  const legs = p.ox - 3.2;
  const tx1 = legs - 0.25;
  const tx0 = x0 + 3.0;
  for (const s of [-1, 1]) {
    k.cylX("alloy", tx0, tx1, 1.05, s * 1.02, 0.1, 10);
    k.cylX("steel", tx1 - 0.02, tx1 + 0.02, 1.05, s * 1.02, 0.115, 10);
    for (const f of [0.2, 0.8]) {
      const x = tx0 + (tx1 - tx0) * f;
      k.blk("chassis", x - 0.04, x + 0.04, 1.05, yr - 0.05, ...ord(s * 0.92, s * 1.1));
    }
  }
  k.mass("body2", tx0 - 0.95, tx0 - 0.1, 0.7, yr - 0.06, -1.15, -0.75, 12);
  k.endPanel("seam", 1, tx0 - 0.1, -1.1, -0.8, 0.75, yr - 0.12, 0.006, 0.02);
  // the saddles: the upper coupler under the front, the subframe under the rear over the axles
  k.blk("chassis", x1 - 1.6, x1 - 0.3, p.under ?? b.floor - 0.06, yc - ry * 0.7, -0.5, 0.5);
  k.blk("chassis", x0 + 0.1, x0 + 3.0, 0.98, yc - ry * 0.72, -0.5, 0.5);
  k.blk("chassis", x0 - 0.12, x0 + 0.6, 0.55, 1.0, -0.5, 0.5);
  trailerGear(k, b, p);
}
