// The Rocket's bar frame, cylinder frames, cylinders' fittings, feed pump and
// footplate (rocket.ts), for both versions: as built, two black beams on each
// flank of the boiler at the cylinders' 35 degrees; rebuilt, a plate frame hung
// from the boiler by two slotted brackets, and a wooden buffer beam at the front.

import type { Vec3 } from "./meshCore.ts";
import { axleHeight } from "./steamGear.ts";
import type { Steam } from "./steamParts.ts";
import { crewman } from "./rocketCrew.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { DRIVER, PUMP, ROCKET, TRAILER, axisPlate, cylinderAxis, isRebuilt, pipe, rod, stud, type V } from "./rocketKit.ts";

const TOP = ROCKET.frameTop;

/** The bar frame inside the wheels, the horn guides and axle boxes, the springs above them, the ends. */
function frame(t: Steam, v: V): void {
  const m = t.m;
  const L = ROCKET.length;
  m.scope("frames", () => {
    for (const s of [-1, 1]) {
      t.sideBox("frame", s, isRebuilt(v) ? 0.12 : 0.03, L - 0.1, TOP - 0.09, TOP, 0.53, 0.62);
      // the tie rod under it from the driving horns to the trailing ones
      rod(t, "frame", [DRIVER.x + 0.16, 0.52, s * 0.575], [TRAILER.x - 0.16, 0.36, s * 0.575], 0.016);
    }
    for (const w of [DRIVER, TRAILER]) {
      const ay = axleHeight(w);
      const foot = w === DRIVER ? 0.5 : 0.22;
      for (const s of [-1, 1]) {
        m.scope("horn guides", () => {
          for (const dx of [-0.16, 0.16]) t.sideBox("frame", s, w.x + dx - 0.035, w.x + dx + 0.035, foot, TOP - 0.05, 0.54, 0.61);
          t.sideBox("frame", s, w.x - 0.19, w.x + 0.19, foot - 0.03, foot + 0.02, 0.535, 0.615);
          t.sideBox("black", s, w.x - 0.125, w.x + 0.125, ay - 0.12, ay + 0.13, 0.52, 0.63);
        });
      }
    }
    for (const s of [-1, 1]) {
      m.scope("springs", () => {
        // the driving axle's leaves on the frame, under the boiler
        for (const [k, half] of [0.42, 0.32, 0.2].entries()) t.sideBox("steel", s, DRIVER.x - half, DRIVER.x + half, TOP + 0.02 + k * 0.032, TOP + 0.05 + k * 0.032, 0.55, 0.6);
        t.sideBox("black", s, DRIVER.x - 0.05, DRIVER.x + 0.05, TOP - 0.01, TOP + 0.13, 0.54, 0.61);
      });
    }
  });
  m.scope("front end", () => {
    if (!isRebuilt(v)) {
      // as built nothing but a thin crossbar joins the frame bars
      t.box("frame", 0, 0.045, TOP - 0.05, TOP + 0.01, -0.66, 0.66);
      return;
    }
    // the rebuild's wooden buffer beam with rounded ends, its ring and leather buffers
    const [y0, y1] = [0.72, 1.0];
    const outline: Vec3[] = [];
    for (const [z, y] of [[-0.98, y0 + 0.07], [-0.9, y0], [0.9, y0], [0.98, y0 + 0.07], [0.98, y1 - 0.07], [0.9, y1], [-0.9, y1], [-0.98, y1 - 0.07]]) outline.push([t.X(0.05), y!, z!]);
    m.slab("beam", outline, [-0.13, 0, 0]);
    for (const s of [-1, 1]) t.cylX("black", 0, 0.052, s * 0.8, 0.86, 0.125, 16);
    t.cylX("black", 0.035, 0.052, 0, 0.87, 0.06, 12);
    rod(t, "rivet", [0.02, 0.87, 0], [0.05, 0.87, 0], 0.03, 8);
    // "No 1": the o small and raised, reading from the front (toward -z)
    const h = 0.15;
    const w = h * 0.62;
    const put = (text: string, z: number, y: number, hh: number, ww: number) => {
      const half = strokeWidth(text, ww, 0.02) / 2;
      m.facets("beamText", strokeText(text, z + half, y, hh, ww, 0.02, true, hh * 0.2).map(([p, q]): Vec3 => [t.X(0.046), q, p]), [1, 0, 0]);
    };
    put("N", 0.45, 0.79, h, w);
    put("o", 0.29, 0.86, 0.08, 0.06);
    put("1", -0.27, 0.79, h, w * 0.8);
  });
  m.scope("footplate", () => {
    const f = ROCKET.footplate;
    t.box("deck", ROCKET.firebox.x1 - 0.01, L, TOP + 0.002, f, -0.82, 0.82);
    t.box("frame", L - 0.1, L - 0.03, TOP - 0.13, TOP + 0.003, -0.7, 0.7);
    // two rubbing blocks and the drawbar's jaw between them
    for (const s of [-1, 1]) t.sideBox("black", s, L - 0.05, L + 0.04, 0.72, 0.9, 0.16, 0.27);
    t.box("steel", L - 0.03, L + 0.12, 0.8, 0.86, -0.08, 0.08);
  });
}

/** As built: the pair of beams on each flank of the boiler, bolted through, the saddles carrying the cylinder outside them, the slide bars' brackets. */
function inclinedFrames(t: Steam, v: V): void {
  t.m.scope("cylinder frames", () => {
    for (const s of [-1, 1]) {
      for (const [o0, o1] of [[0.16, 0.28], [-0.28, -0.16]] as const) {
        axisPlate(t, v, "black", s, 0.84, 2.2, o0, o1, 0.525, 0.6);
        for (let k = 0; k < 7; k++) {
          const [x, y] = cylinderAxis(v, 0.92 + k * 0.2, (o0 + o1) / 2);
          stud(t, "rivet", [x, y, s * 0.6], [0, 0, s], 0.024, 0.02);
        }
      }
      // the plate between the beams behind the cylinder, and the two saddles
      axisPlate(t, v, "black", s, 1.42, 2.14, -0.165, 0.165, 0.54, 0.585);
      for (const a of [1.5, 1.9]) axisPlate(t, v, "black", s, a, a + 0.12, -0.13, 0.13, 0.58, 0.88);
    }
  });
}

/** As rebuilt: the plate frame beside the firebox, hung from the barrel by two slotted brackets. */
function plateFrames(t: Steam, v: V): void {
  t.m.scope("cylinder frames", () => {
    for (const s of [-1, 1]) {
      t.sideBox("black", s, 1.32, 3.12, TOP - 0.02, TOP + 0.14, 0.555, 0.61);
      t.sideBox("black", s, 2.2, 3.12, TOP + 0.12, TOP + 0.3, 0.557, 0.608);
      for (const x of [1.5, 2.28]) {
        // a bracket: two bars and the pieces between its slots
        for (const dx of [-0.055, 0.055]) t.sideBox("black", s, x + dx - 0.018, x + dx + 0.018, TOP + 0.1, 1.76, 0.5, 0.606);
        for (const y of [1.08, 1.4, 1.73]) t.sideBox("black", s, x - 0.05, x + 0.05, y - 0.035, y + 0.035, 0.48, 0.6);
        for (const y of [1.08, 1.4, 1.73]) stud(t, "rivet", [x, y, s * 0.6], [0, 0, s], 0.02, 0.018);
      }
      for (const a of [1.5, 1.92]) axisPlate(t, v, "black", s, a, a + 0.12, -0.085, 0.12, 0.6, 0.88);
      for (let k = 0; k < 6; k++) stud(t, "rivet", [2.4 + k * 0.13, TOP + 0.25, s * 0.608], [0, 0, s], 0.02, 0.018);
    }
  });
}

/** The steam chest on each cylinder, its valve rod, the cylinder's bolted cover and the slide bars' end brackets. */
function cylinderFittings(t: Steam, v: V): void {
  const up = isRebuilt(v) ? 1 : -1;
  const zc = ROCKET.cylinderZ;
  const { far } = ROCKET.cylinder;
  t.m.scope("cylinder fittings", () => {
    for (const s of [-1, 1]) {
      const at = (k: number, off: number, z: number): Vec3 => {
        const [x, y] = cylinderAxis(v, k, off);
        return [x, y, s * z];
      };
      const [a, b] = up > 0 ? [0.1, 0.25] : [-0.26, -0.1];
      axisPlate(t, v, "black", s, 1.52, 2.0, a, b, 0.86, 1.012);
      rod(t, "steel", at(1.05, up * 0.19, 0.92), at(1.53, up * 0.19, 0.92), 0.014);
      // the far cover's boss and its bolts
      rod(t, "brass", at(far - 0.01, 0, zc), at(far + 0.05, 0, zc), 0.03, 8);
      for (let k = 0; k < 6; k++) {
        const g = ((k + 0.5) / 6) * Math.PI * 2;
        const p = at(far, 0.135 * Math.sin(g), zc + 0.135 * Math.cos(g));
        stud(t, "rivet", [p[0], p[1], p[2]], [-Math.cos(v.incline), Math.sin(v.incline), 0], 0.02, 0.022);
      }
      // the gland the piston rod runs in, and the brackets holding the slide bars
      rod(t, "black", at(1.36, 0, zc), at(1.46, 0, zc), 0.062, 10);
      for (const [o0, o1] of [[0.128, 0.165], [-0.165, -0.128]] as const) {
        axisPlate(t, v, "black", s, 0.86, 0.91, o0, o1, isRebuilt(v) ? 0.6 : 0.59, zc + 0.09);
        axisPlate(t, v, "black", s, 1.38, 1.43, o0, o1, 0.59, zc + 0.09);
      }
    }
  });
  t.m.scope("valve gear shaft", () => {
    // the shaft across the back, with its two handles
    const [x, y] = isRebuilt(v) ? [2.98, 1.7] : [2.8, 1.74];
    rod(t, "steel", [x, y, -0.92], [x, y, 0.92], 0.018, 8);
    for (const s of [-1, 1]) {
      const [cx, cy] = cylinderAxis(v, 2.0, up * 0.18);
      rod(t, "steel", [x, y, s * 0.9], [cx, cy, s * 0.92], 0.014);
    }
    for (const z of [0.3, 0.42]) {
      rod(t, "steel", [x, y, z], [x + 0.06, y - (isRebuilt(v) ? -0.16 : 0.16), z], 0.013);
      const k = isRebuilt(v) ? 1 : -1;
      rod(t, "brass", [x + 0.06, y + 0.16 * k, z], [x + 0.09, y + 0.28 * k, z], 0.02, 8);
    }
    t.box("steel", x - 0.015, x + 0.015, 1.55, y, -0.4, -0.37);
  });
}

/** The feed pump on the right: its barrel along the cylinder, a bracket, the delivery pipe to the boiler, the suction pipe to the tender. */
function feedPump(t: Steam, v: V): void {
  const z = ROCKET.cylinderZ + PUMP.dz;
  const b = ROCKET.boiler;
  const at = (k: number, off: number = v.pump, w: number = z): Vec3 => {
    const [x, y] = cylinderAxis(v, k, off);
    return [x, y, w];
  };
  t.m.scope("feed pump", () => {
    rod(t, "black", at(PUMP.t0), at(PUMP.t1), PUMP.r, 10);
    // the glands at both ends
    rod(t, "brass", at(PUMP.t0 - 0.01), at(PUMP.t0 + 0.05), PUMP.r + 0.008, 10);
    rod(t, "brass", at(PUMP.t1 - 0.05), at(PUMP.t1 + 0.01), PUMP.r + 0.008, 10);
    // the bracket to the cylinder's cover
    rod(t, "frame", at(ROCKET.cylinder.near + 0.03, v.pump * 0.5, ROCKET.cylinderZ + 0.04), at(ROCKET.cylinder.near + 0.03), 0.025, 4);
    if (isRebuilt(v)) {
      // the delivery pipe up to the clack on the boiler's side, the suction pipe back to the footplate
      const clack: Vec3 = [1.95, b.y - 0.12, b.r + 0.02];
      pipe(t, "copper", [at(PUMP.t0 + 0.08), [1.98, b.y - 0.12, 1.0], clack], 0.022);
      t.cylY("brass", clack[0], clack[2], clack[1] - 0.06, clack[1] + 0.06, 0.045, 8);
      pipe(t, "copper", [at(PUMP.t1), at(2.2), [3.3, 1.2, 0.98], [3.36, 0.9, 0.8]], 0.022);
      return;
    }
    // a brass valve above the pump: the feed loops over the cylinder's end and
    // down again to the boiler's belly, the suction pipe drops to the footplate
    rod(t, "steel", at(PUMP.t1), at(2.1), 0.03, 8);
    rod(t, "brass", at(2.08), at(2.24), 0.045, 8);
    const zi = ROCKET.cylinderZ + 0.03;
    pipe(t, "copper", [at(2.1, 0.12, zi), at(2.3, 0.2, zi), at(2.5, 0.08, zi), at(2.5, -0.2, z - 0.02), at(2.2, -0.36, z - 0.02), at(1.7, -0.42, 0.95), [2.02, 1.12, 0.5]], 0.024, 3, 8);
    rod(t, "brass", at(2.02, 0.12, zi), at(2.14, 0.12, zi), 0.036, 8);
    t.cylX("brass", 1.93, 2.06, 0.47, 1.12, 0.045, 8);
    pipe(t, "copper", [at(2.2), at(2.32, -0.36), [3.12, 0.98, 0.95], [3.16, 0.9, 0.8]], 0.022, 2, 8);
  });
}

/** The engine's own parts but the boiler. */
export function drawEngine(t: Steam, v: V): void {
  frame(t, v);
  if (isRebuilt(v)) plateFrames(t, v);
  else inclinedFrames(t, v);
  cylinderFittings(t, v);
  feedPump(t, v);
  crewman(t, { x: 3.45, z: 0.05, y: ROCKET.footplate, facing: 1, pose: "driver", hand: [2.98, 1.86, -0.16] });
}
