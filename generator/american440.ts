// The Golden Spike 4-4-0s of 1869: the Central Pacific's Jupiter (No. 60, a wood burner by
// Schenectady) and the Union Pacific's No. 119 (a coal burner by Rogers), as the National Park
// Service's replicas at Promontory Summit. Two engines of one wheel arrangement and little else:
// the smokebox, stack, lamp and its stand, domes, bell, cab and cowcatcher are each measured on
// its own photographs, through cameras fitted to its wheels (assets/american-440/SOURCES.md,
// "Measurements"). Running gear and animation are the steam kit's (steamLoco.ts, steamGear.ts);
// the tender is american440Tender.ts. Source x from the front coupler face, y up from the rail,
// z across (+z the engine's right). See docs/models/us-steam.md, "The 4-4-0's shape".

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { LocoSpec } from "./steamLoco.ts";
import { Steam } from "./steamParts.ts";
import { block, side } from "./vehicleParts.ts";
import { hexagon, octagon, steamLodSpec } from "./lodSteam.ts";
import { LOD_GLASS, fitLod, lodPolygon, lodRoofBox, lodShell } from "./lodKit.ts";
import { AMERICAN_PALETTE, americanWheel, at, BOARD, CAB, cutRect, CYL, DRIVER_D, DRIVERS, ENGINES, fan, fender, HEADS, hexa, letter, outline, PILOT, sideFace, TRUCK, TRUCK_D, turnX, turnY, XC, type AmericanLivery, type Engine, type Face, type Station } from "./american440Parts.ts";
import { bell, boiler, domes, headlamp, smokebox, stack } from "./american440Boiler.ts";
import { cab, fittings } from "./american440Cab.ts";
import { american440TenderSpec, tenderLodParts } from "./american440Tender.ts";

export type { AmericanLivery } from "./american440Parts.ts";

// --- front end -------------------------------------------------------------------------------

/** The cowcatcher: deep slats raked from the beam's face to a vee bar just over the rail, the link bar lying on its ridge. No coupler stands over it. */
function pilot(t: Steam, e: Engine): void {
  const m = t.m;
  const { x0, x1, y0, y1, half, corner, prow, foot } = PILOT;
  const jupiter = e.livery === "jupiter";
  m.scope("front pilot", () => {
    m.scope("beam", () => {
      t.box("pilot", x0, x1, y0, y1, -half, half);
      // the gold panels on its ends
      if (jupiter) for (const s of [-1, 1]) {
        const f = sideFace(t, s, half);
        outline(m, "pilotLine", f, cutRect(x0 + 0.16, x1 - 0.03, y0 + 0.03, y1 - 0.03, 0.02), 0.014, 0.004);
        outline(m, "pilotLine", f, cutRect(x0 + 0.02, x0 + 0.13, y0 + 0.03, y1 - 0.03, 0.02), 0.012, 0.004);
      }
    });
    const n = jupiter ? 7 : 9;
    const u = Math.hypot(corner[0] - prow, corner[1]);
    m.scope("slats", () => {
      for (const s of [-1, 1]) {
        // along the vee bar from the prow to the corner
        const [dx, dz] = [(corner[0] - prow) / u, (s * corner[1]) / u];
        for (let k = 0; k < n; k++) {
          const f = (k + 0.62) / n;
          const [tx, ty, tz] = [x0 - 0.015, y1 - 0.012, s * f * (half - 0.03)];
          const [fx, fy, fz] = [prow + 0.05 + f * (corner[0] - prow), foot[1] - 0.02, s * f * corner[1]];
          const w = jupiter ? 0.036 : 0.033;
          const a = [at(t, tx, ty, tz - w), at(t, tx, ty, tz + w), at(t, fx + s * dx * w, fy, fz + s * dz * w), at(t, fx - s * dx * w, fy, fz - s * dz * w)];
          const b = a.map(([X, y, z], i): Vec3 => (i < 2 ? [X - 0.07, y - 0.1, z] : [X - 0.09, y - 0.03, z - s * 0.03]));
          hexa(m, "pilot", a, b);
          // the painted line down its face: gold to a leaf at the foot, or a vermilion loop
          const lerp = (g: number, h: number): Vec3 => {
            const mix = (p: Vec3, q: Vec3, r: number): Vec3 => [p[0] + (q[0] - p[0]) * r, p[1] + (q[1] - p[1]) * r, p[2] + (q[2] - p[2]) * r];
            const p = mix(mix(a[0]!, a[1]!, h), mix(a[3]!, a[2]!, h), g);
            return [p[0] + 0.005, p[1] + 0.004, p[2] + s * 0.001];
          };
          const line = (g0: number, g1: number, h: number, c = 0.5) => fan(m, "pilotLine", [lerp(g0, c - h), lerp(g0, c + h), lerp(g1, c + h), lerp(g1, c - h)], [1, 0.6, s * 0.3]);
          if (jupiter) {
            line(0.06, 0.84, 0.1);
            fan(m, "pilotLine", [lerp(0.84, 0.5), lerp(0.89, 0.24), lerp(0.96, 0.5), lerp(0.89, 0.76)], [1, 0.6, s * 0.3]);
          } else {
            line(0.05, 0.66, 0.09, 0.27);
            line(0.05, 0.66, 0.09, 0.73);
            fan(m, "pilotLine", [lerp(0.69, 0.5), lerp(0.77, 0.25), lerp(0.88, 0.5), lerp(0.77, 0.75)], [1, 0.6, s * 0.3]);
          }
        }
      }
    });
    m.scope("foot", () => {
      for (const s of [-1, 1]) {
        const ring = (y: number): Vec3[] => [at(t, prow - 0.05, y, 0), at(t, corner[0] - 0.02, y, s * (corner[1] + 0.05)), at(t, corner[0] + 0.12, y, s * (corner[1] + 0.05)), at(t, prow + 0.14, y, 0)];
        hexa(m, "pilot", ring(foot[0]), ring(foot[1]));
        // the gold line along its face, lying on it
        const on = (k: number): Vec3 => { const [p, q] = [at(t, prow - 0.05, 0.145, 0), at(t, corner[0] - 0.02, 0.145, s * (corner[1] + 0.05))]; return [p[0] + (q[0] - p[0]) * k, 0.145, q[2] * k]; };
        if (jupiter) m.rod("pilotLine", on(0.05), on(0.96), 0.012, 4);
        // the foot's own length back to the post under the beam's end
        t.sideBox("pilot", s, corner[0] + 0.04, x1 - 0.16, foot[0] + 0.005, foot[1] - 0.005, corner[1] - 0.06, corner[1] + 0.045);
        hexa(m, "pilot", [at(t, 1.36, y0 + 0.01, s * 1.1), at(t, 1.5, y0 + 0.01, s * 1.1), at(t, 1.44, foot[1] - 0.01, s * 1.13), at(t, 1.3, foot[1] - 0.01, s * 1.13)],
          [at(t, 1.36, y0 + 0.01, s * 1.16), at(t, 1.5, y0 + 0.01, s * 1.16), at(t, 1.44, foot[1] - 0.01, s * 1.19), at(t, 1.3, foot[1] - 0.01, s * 1.19)]);
      }
    });
    // the link bar for coupling ahead, hinged on the beam and laid down the ridge
    m.scope("link bar", () => {
      m.rod("pilot", at(t, x0 - 0.06, y1 - 0.03, 0), at(t, prow + 0.14, foot[1] + 0.06, 0), 0.042, 8);
      t.cylZ("pilot", x0 - 0.05, y1 - 0.01, -0.1, 0.1, 0.06, 8);
      hexa(m, "pilot", [at(t, prow + 0.02, 0.2, -0.065), at(t, prow + 0.02, 0.2, 0.065), at(t, prow + 0.3, 0.46, 0.065), at(t, prow + 0.3, 0.46, -0.065)],
        [at(t, prow + 0.09, 0.19, -0.065), at(t, prow + 0.09, 0.19, 0.065), at(t, prow + 0.36, 0.44, 0.065), at(t, prow + 0.36, 0.44, -0.065)]);
    });
    // the long braces from the smokebox's sides to the beam, on their feet
    m.scope("braces", () => {
      for (const s of [-1, 1]) {
        m.rod("black", at(t, e.sb[0] + (jupiter ? 0.25 : 0.95), e.y - 0.1, s * (e.sr + 0.01)), at(t, x0 + 0.24, y1 + 0.02, s * 0.66), 0.028, 6);
        t.box("black", x0 + 0.1, x0 + 0.36, y1 - 0.004, y1 + 0.03, s * 0.56, s * 0.76);
      }
    });
    // the dark timbers behind the slats
    m.scope("backing", () => { for (const s of [-1, 1]) t.sideBox("black", s, x0 + 0.1, x1 - 0.1, 0.5, y0 + 0.005, 0.42, 0.5); });
  });
}

// --- running gear ----------------------------------------------------------------------------

/** One cylinder with its steam chest, in the engine's turning unit: brass throughout, Jupiter's chest over a blue band, No. 119's with the builder's plate. */
function cylinder(livery: AmericanLivery) {
  const jupiter = livery === "jupiter";
  return (m: MeshBuilder, s: number, c: { x0: number; x1: number; y: number; z: number; r: number }): void => {
    const t = new Steam({}, c.x1, m);
    const len = c.x1 - c.x0;
    // x from the front cover's plane rearward
    const turn = (prof: readonly Station[], n = 16) => turnX(t, c.z, c.y, prof, n);
    const f = jupiter ? 0.015 : 0.035;
    turn([[len, 0, "smokebox"], [len, c.r * 0.9, "brass"], [len - 0.01, c.r + f, "brass"], [len - 0.06, c.r + f, "brass"], [len - 0.075, c.r, "brass"], [0.13, c.r, "brass"], [0.11, c.r + f, "brass"], [0.05, c.r + f, "brass"], [0.01, c.r - 0.01, "brass"], [0, c.r - 0.05, "brass"],
      [0.025, c.r - 0.075, jupiter ? "chrome" : "brass"], [0.02, 0.09, jupiter ? "chrome" : "brass"], [-0.01, 0.055, "brass"], [-0.04, 0.045, "brass"], [-0.06, 0.02, "brass"], [-0.06, 0, "brass"]]);
    const z = (h: number): [number, number] => [c.z - h, c.z + h];
    const [b0, b1, top] = jupiter ? [0.1, 0.84, 0.62] : [0.12, 0.98, 0.7];
    const [Y0, Y1, Y2] = [c.y + c.r * 0.8, c.y + 0.4, c.y + top];
    block(m, jupiter ? "livery" : "smokebox", c.x1 - b1, c.x1 - b0, Y0, Y1, ...z(0.225));
    block(m, "brass", c.x1 - b1 + 0.05, c.x1 - b0 - 0.04, Y1 - 0.004, Y2, ...z(0.2));
    block(m, jupiter ? "brass" : "smokebox", c.x1 - b1 + 0.02, c.x1 - b0 - 0.01, Y2 - 0.003, Y2 + 0.022, ...z(0.225));
    const face: Face = { at: (u, v, off) => [c.x1 - u, v, c.z + s * (0.225 + off)], n: [0, 0, s], reads: -s };
    if (jupiter) {
      outline(m, "lining", face, cutRect(b0 + 0.03, b1 - 0.03, c.y + 0.275, Y1 - 0.02, 0.02), 0.01, 0.004);
      turnY(t, (b0 + b1) / 2, c.z, [[Y2 + 0.02, 0.05, "brass"], [Y2 + 0.05, 0.022, "brass"], [Y2 + 0.08, 0.04, "brass"], [Y2 + 0.12, 0.03, "brass"], [Y2 + 0.16, 0, "brass"]], 7);
    } else {
      // the builder's plate and the relief valve on the chest's front
      block(m, "brass", c.x1 - b1 + 0.03, c.x1 - b0 - 0.13, c.y + 0.24, Y1 + 0.02, ...(s > 0 ? [c.z + 0.2, c.z + 0.235] : [c.z - 0.235, c.z - 0.2]) as [number, number]);
      letter(m, face, (b0 + b1) / 2 + 0.05, c.y + 0.275, "ROGERS", 0.1, 0.015, "soot", 0.75, 0.16);
      turnX(t, c.z + s * 0.05, Y1 + 0.13, [[b0 + 0.05, 0.05, "brass"], [b0, 0.05, "brass"], [b0 - 0.03, 0.03, "brass"], [b0 - 0.1, 0.025, "brass"], [b0 - 0.1, 0, "brass"]], 7);
    }
    // the valve's rod back to its rocker
    turnX(t, c.z, Y1 + 0.1, [[len + 1.12, 0, "rod"], [len + 1.12, 0.018, "rod"], [b1 - 0.06, 0.018, "rod"]], 6);
    turnX(t, c.z, Y1 + 0.1, [[b1 + 0.1, 0, "brass"], [b1 + 0.1, 0.045, "brass"], [b1 - 0.06, 0.05, "brass"]], 8);
    block(m, "steel", c.x0 - 1.14, c.x0 - 1.0, Y1 + 0.05, Y1 + 0.15, ...z(0.045));
    // the saddle's wing under the smokebox
    block(m, "smokebox", c.x0 + 0.1, c.x1 - 0.12, c.y - 0.1, Y1 + 0.06, ...side(s, 0.45, CYL.z - 0.2));
    // the cylinder cocks' rod
    block(m, "black", c.x0 + 0.05, c.x1 - 0.1, c.y - c.r - 0.05, c.y - c.r - 0.03, c.z - 0.01, c.z + 0.01);
    for (const u of [0.2, len - 0.15]) block(m, "turned", c.x1 - u - 0.02, c.x1 - u + 0.02, c.y - c.r - 0.06, c.y - c.r + 0.03, c.z - 0.02, c.z + 0.02);
    // the fenders over this side's drivers ride with them
    for (const x of DRIVERS) fender(m, s, XC - x, (DRIVER_D / 2) * 0.994, 0.835, -0.08, Math.PI + 0.08, jupiter ? 0.03 : 0.062, [0.66, 0.884], 14);
  };
}

/** The rods' flat bars with their strapped brass ends. */
function rod(m: MeshBuilder, s: number, name: string, pts: ReadonlyArray<readonly [number, number]>, z0: number, z1: number): void {
  const flat = (mat: string, a: readonly [number, number], b: readonly [number, number], ha: number, hb: number, pa: number, pb: number, w0: number, w1: number): void => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const [c, d] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    const P = (p: readonly [number, number], k: number, h: number): Vec3 => [p[0] + c * k - d * h, p[1] + d * k + c * h, s * w1];
    m.slab(mat, [P(a, -pa, -ha), P(b, pb, -hb), P(b, pb, hb), P(a, -pa, ha)], [0, 0, -s * (w1 - w0)]);
  };
  if (name === "crosshead") {
    const [x, y] = pts[0]!;
    block(m, "steel", x - 0.19, x + 0.17, y - 0.085, y + 0.085, ...side(s, z0, z1));
    block(m, "brass", x - 0.06, x + 0.04, y + 0.084, y + 0.16, ...side(s, z0 + 0.035, z1 - 0.06));
    return;
  }
  const main = name === "main-rod";
  const [a, b] = [pts[0]!, pts[pts.length - 1]!];
  flat("rod", a, b, main ? 0.038 : 0.042, main ? 0.055 : 0.042, 0.06, 0, z0 + 0.006, z1 - 0.008);
  // the strap about each crank pin, its brass between steel
  for (let i = main ? pts.length - 1 : 0; i < pts.length; i++) {
    const p = pts[i]!, q = i === 0 ? b : a;
    flat("steel", p, q, 0.082, 0.082, 0.11, 0.25 - Math.hypot(q[0] - p[0], q[1] - p[1]), z0, z1);
    flat("brass", p, q, 0.087, 0.087, 0.07, 0.07 - Math.hypot(q[0] - p[0], q[1] - p[1]), z0 + 0.004, z1 + 0.004);
  }
}

/** The leading truck's frame inside its wheels, with a fender over each. */
function truck(t: Steam, e: Engine): void {
  const m = t.m;
  for (const s of [-1, 1]) {
    t.sideFrame("frame", s, TRUCK[0] - 0.5, TRUCK[1] + 0.5, 0.3, 0.46, 0.57, 0.65);
    t.sideBox("frame", s, TRUCK[0] + 0.5, TRUCK[1] - 0.5, 0.45, 0.58, 0.57, 0.64);
    const rim = e.livery === "jupiter" ? 0.02 : 0.045;
    const ay = (TRUCK_D / 2) * Math.cos(Math.PI / 18);
    fender(m, s, t.X(TRUCK[0]), ay, 0.44, 0.35, 2.72, rim, [0.66, 0.872], 10);
    fender(m, s, t.X(TRUCK[1]), ay, 0.44, 0.44, 2.95, rim, [0.66, 0.872], 10);
    for (const x of TRUCK) t.sideBox("frame", s, x - 0.02, x + 0.02, 0.45, 0.815, 0.6, 0.67);
  }
  t.box("frame", 2.75, 3.15, 0.34, 0.56, -0.58, 0.58);
}

/** The engine's spec: the kit draws the plate frames behind the cylinders, the boards, the truck and the motion, `extras` the rest. */
export function american440EngineSpec(livery: AmericanLivery): LocoSpec {
  const e = ENGINES[livery];
  return {
    title: "Golden Spike 4-4-0",
    palette: { ...AMERICAN_PALETTE[livery], door: { color: "#234b36", roughness: 0.5 } },
    heads: HEADS,
    beams: { front: false, rear: false },
    runningBoard: { profile: [[e.board, BOARD[0]], [7.4, BOARD[0]], [7.55, BOARD[1]], [10.5, BOARD[1]]], half: 1.25, valance: 0 },
    frame: { x0: 5.7, x1: 10.0, top: 1.34 },
    bogies: [{ x0: 1.5, x1: 4.4, y: 0.4, own: true }],
    drawOnTruckFrame: (t) => truck(t, e),
    gear: {
      wheels: [
        ...TRUCK.map((x) => ({ x, d: TRUCK_D, spokes: 0 })),
        ...DRIVERS.map((x) => ({ x, d: DRIVER_D, spokes: e.spokes })),
      ],
      engines: [{ coupled: [2, 3], main: 2, cylinder: { x0: CYL.x0, x1: CYL.x1, y: CYL.y, r: CYL.r }, crank: 0.305, phase: 0.5 }],
      cylinderZ: CYL.z, reference: 2, wheelMaterial: "wheel", noCounterweights: true, ownCylinders: true,
      cylinderDressing: cylinder(livery), rodShape: rod,
      // Jupiter weights its main driver alone
      ownWheel: americanWheel(livery, (X) => (Math.abs(X - (XC - DRIVERS[0])) < 0.1 ? 0.42 : livery === "jupiter" ? 0 : 0.3)),
    },
    extras: (t) => {
      pilot(t, e);
      smokebox(t, e);
      boiler(t, e);
      stack(t, e);
      headlamp(t, e);
      domes(t, e);
      bell(t, e);
      fittings(t, e);
      cab(t, e);
    },
  };
}

export const american440Spec = (livery: AmericanLivery, tender: boolean): LocoSpec => (tender ? american440TenderSpec(livery) : american440EngineSpec(livery));

/**
 * The engine from afar: the kit's adapter over its plain volumes, with what names it: the
 * funnel or the straight stack, the lamp on its shelf, the cowcatcher and the brass cylinders.
 */
export function american440Distant(livery: AmericanLivery, tender: boolean, budget: number): MeshBuilder {
  const spec = american440Spec(livery, tender);
  if (tender) {
    // the kit's bodies, without its lump of coal
    const s = steamLodSpec({ ...spec, coal: undefined }, octagon);
    s.parts.push(...tenderLodParts(livery, (x) => 3.4 - x));
    return fitLod(s, budget);
  }
  const e = ENGINES[livery];
  const jupiter = livery === "jupiter";
  const X = (x: number) => XC - x;
  const base: LocoSpec = {
    ...spec,
    boiler: { x0: e.sb[0], x1: CAB.x0, y: e.y, r: e.sr - 0.04, smokebox: e.sb[1] - e.sb[0] },
    chimney: jupiter ? { x: e.stack, top: 3.25, r: 0.28 } : { x: e.stack, top: 4.56, r: 0.22 },
    cab: {
      x0: CAB.x0, x1: CAB.x1, half: [[CAB.half, CAB.floor], [CAB.half, CAB.eave], [0, CAB.eave + 0.06]], roofY: CAB.eave, mat: "cabPaint",
      windows: [{ x0: CAB.x0 + 0.15, x1: CAB.x1 - 0.15, y0: 2.28, y1: 2.94 }],
    },
    frame: { x0: 1.7, x1: 10.2, top: 1.4 },
    gear: { ...spec.gear, engines: [] },
  };
  const lod = (ring: typeof octagon) => {
    const s = steamLodSpec(base, ring);
    if (jupiter) s.parts.push({ draw: (m) => m.scope("funnel", () => lodShell(m, { y0: 3.2, tip: [[3.2, 0.3], [4.1, 0.77], [4.62, 0.8]], hw: [[3.2, 0.3], [4.1, 0.77], [4.62, 0.8]], xc: X(e.stack), side: [[3.2, 4.62, "smokebox"]], end: [[3.2, 4.62, "smokebox"]], roof: "smokebox" })) });
    const { x: [x0, x1], y: [y0, y1], half } = e.lamp;
    s.parts.push({ draw: (m) => m.scope("headlamp", () => {
      lodRoofBox(m, "livery", X(x1), X(x0), half, half, y0 - 0.08, y1);
      const [a, b, q] = [y0 + 0.12, y1 - 0.12, 0.25];
      lodPolygon(m, LOD_GLASS, [[X(x0) + 0.01, a, -q], [X(x0) + 0.01, a, q], [X(x0) + 0.01, b, q], [X(x0) + 0.01, b, -q]], [1, 0, 0]);
    }) });
    s.parts.push({ draw: (m) => m.scope("pilot", () => {
      const p = PILOT;
      const tip: Vec3 = [X(0), 0.1, 0];
      for (const z of [-p.half, p.half]) {
        const top: Vec3 = [X(p.x0), p.y1, z], ridge: Vec3 = [X(p.x0), p.y1, 0], foot: Vec3 = [X(p.corner[0]), 0.1, z * 0.96];
        lodPolygon(m, "pilot", [tip, top, ridge], [1, 0.6, Math.sign(z) * 0.3]);
        lodPolygon(m, "pilot", [tip, foot, top], [1, 0.2, Math.sign(z)]);
      }
    }) });
    const dome = (mat: string, x: number, r: number, top: number) => s.parts.push({ draw: (m) => m.scope("dome", () => lodRoofBox(m, mat, X(x) - r, X(x) + r, r, r * 0.8, e.y + e.r * 0.8, top)) });
    s.parts.push({ draw: (m) => m.scope("roof", () => lodRoofBox(m, "roof", X(10.6), X(8.14), 1.46, 1.0, 3.05, jupiter ? 3.26 : 3.41)) });
    dome(jupiter ? "livery" : "panel", e.sand, 0.32, jupiter ? 3.25 : 3.45);
    dome("brass", e.steam, 0.37, jupiter ? 3.52 : 3.62);
    const z = CYL.z + CYL.r;
    s.parts.push({ optional: 20, draw: (m) => m.scope("cylinders", () => lodRoofBox(m, "brass", X(CYL.x1), X(CYL.x0), z, z - 0.06, CYL.y - CYL.r, 1.5)) });
    return s;
  };
  try {
    return fitLod(lod(octagon), budget);
  } catch {
    return fitLod(lod(hexagon), budget);
  }
}
