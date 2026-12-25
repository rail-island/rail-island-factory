// The Peterbilt 379's rear frame (docs/models/world-trucks-detail.md): the polished quarter fenders ahead of
// the first drive wheels, the flaps, the springs and shafts, the tail with its lamps, drawn after the world
// truck kit's chassis (TruckSpec.ownFittings.truck), and the rolling clip of its ten-hole wheels
// (usTruckParts.ts). After the blue 1993 and the black 2003 tractor in assets/peterbilt-379/.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { fan, strip } from "./americanTruckCab.ts";
import { rollWheels } from "./rolling.ts";
import { axleY, ord, type Kit, type OwnFittingsAt } from "./truckKit.ts";
import { roundLamp, usSpinName } from "./usTruckParts.ts";

export function peterbilt379Tractor(k: Kit, f: OwnFittingsAt): void {
  const c = k.spec.chassis;
  const ay = axleY(f.r);
  const d1 = f.ox - c.axles[1]!.at;
  const d2 = f.ox - c.axles[2]!.at;
  const front = f.ox - c.axles[0]!.at;
  const tail = f.ox - c.length;
  const under = c.frame - 0.28;
  k.m.scope("quarter fenders", () => {
    const arc = (rad: number): Array<[number, number]> => [3, 22, 42, 62, 80, 96].map((g): [number, number] => {
      const a = (g * Math.PI) / 180;
      return [d1 + rad * Math.cos(a), ay + Math.min(rad - f.r + 0.525, rad * Math.sin(a))];
    });
    const [o, i] = [arc(f.r + 0.085), arc(f.r + 0.06)];
    for (const s of [-1, 1]) {
      const [zi, zo] = [s * 0.54, s * 1.215];
      const line = (r: Array<[number, number]>, z: number): Vec3[] => r.map((q): Vec3 => [q[0], q[1], z]);
      strip(k.m, "chrome", line(o, zi), line(o, zo), () => [d1, ay, s * 0.88]);
      strip(k.m, "steel", line(i, zi), line(i, zo), (p) => [p[0] * 2 - d1, p[1] * 2 - ay, p[2]]);
      for (const z of [zi, zo]) strip(k.m, "chrome", line(o, z), line(i, z), (p) => [p[0], p[1], s * 0.88]);
      for (const e of [0, 5]) fan(k.m, "chrome", [[o[e]![0], o[e]![1], zi], [o[e]![0], o[e]![1], zo], [i[e]![0], i[e]![1], zo], [i[e]![0], i[e]![1], zi]], [e === 0 ? 0 : -1, e === 0 ? -1 : 0, 0]);
      // the flap behind the second axle on its bar
      k.blk("rubber", d2 - f.r - 0.115, d2 - f.r - 0.095, 0.2, 0.86, ...ord(s * 0.57, s * 1.2));
      k.blk("steel", d2 - f.r - 0.125, d2 - f.r - 0.085, 0.86, 0.9, ...ord(s * 0.4, s * 1.2));
    }
  });
  k.m.scope("running gear", () => {
    k.pair("chassis", front - 0.62, front + 0.6, 0.62, 0.69, 0.3, 0.4);
    for (const x of [d1, d2]) {
      k.pair("chassis", x - 0.45, x + 0.5, ay + 0.04, ay + 0.13, 0.32, 0.42);
      for (const s of [-1, 1]) k.cylY("rubber", x - 0.34, s * 0.37, ay + 0.1, under + 0.02, 0.11, 6);
    }
    k.m.rod("steel", [front - 1.6, 0.76, 0], [d1, ay + 0.05, 0], 0.055, 6, false);
    k.m.rod("steel", [d1, ay + 0.05, 0], [d2, ay + 0.05, 0], 0.05, 6, false);
    // the tread plate behind the sleeper
    k.blk("alloy", d1 + 0.62, f.cab.back + 0.05, c.frame + 0.002, c.frame + 0.022, -0.5, 0.5);
  });
  k.m.scope("tail", () => {
    k.blk("chassis", tail - 0.02, tail + 0.06, under - 0.02, c.frame - 0.02, -0.6, 0.6);
    for (const s of [-1, 1]) {
      roundLamp(k, "lampTail", [tail - 0.02, 0.88, s * 0.5], [-1, 0, 0], 0.05, 0.02);
      roundLamp(k, "lampAmber", [tail - 0.02, 0.88, s * 0.37], [-1, 0, 0], 0.05, 0.02);
    }
    k.endPanel("plate", -1, tail - 0.02, -0.155, 0.155, 0.79, 0.945, 0.012, 0.02);
  });
}

/** Adds the rolling clip to a built tractor whose wheels usTruckParts.ts tenHoleWheel drew. */
export function rollPeterbilt379(m: MeshBuilder, r: number): MeshBuilder {
  const nodes: string[] = [];
  for (const [front, nth] of [[true, 1], [false, 1], [false, 2]] as const) for (const s of [-1, 1]) nodes.push(usSpinName(front, nth, s));
  rollWheels(m, nodes, 2 * r);
  return m;
}
