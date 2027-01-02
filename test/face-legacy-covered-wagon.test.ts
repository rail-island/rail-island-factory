import { describe, it, expect } from "vitest";
import { coveredWagon, coveredWagonLod } from "../generator/wagonExtras";
import { LP_DIMS, LP_NUMBER, LP_ROOF } from "../generator/coveredWagonLp";
import { Z_DIMS, Z_NUMBER, Z_ROOF } from "../generator/coveredWagonZ";
import { ZAZ_DIMS, ZAZ_LIFT, ZAZ_NUMBER } from "../generator/coveredWagonZaz";
import type { MeshBuilder } from "../generator/meshBuilder";

// What tells the covered wagon's three bodies apart, as the photographs in
// assets/legacy-covered-wagon/ show them (docs/models/wagons.md, "The covered wagon").

type Tri = [number[], number[], number[]];

const groupsOf = (m: MeshBuilder) => (m as unknown as { groups: Map<string, { pos: number[] }> }).groups;
function trisOf(m: MeshBuilder, mat: string): Tri[] {
  const pos = groupsOf(m).get(mat)?.pos ?? [];
  const out: Tri[] = [];
  for (let i = 0; i + 8 < pos.length; i += 9) out.push([pos.slice(i, i + 3), pos.slice(i + 3, i + 6), pos.slice(i + 6, i + 9)]);
  return out;
}
const corners = (m: MeshBuilder, ...mats: string[]) => (mats.length ? mats : [...groupsOf(m).keys()]).flatMap((k) => trisOf(m, k).flat());
/** The outermost |axis| over the point (p, q) of a view along it: along z for a side (p = x), along x for an end (p = z), along y from above (p = x, q = z). */
function reach(m: MeshBuilder, axis: 0 | 1 | 2, sign: number, p: number, q: number): { d: number; mat: string } {
  const [i, j] = axis === 2 ? [0, 1] : axis === 0 ? [2, 1] : [0, 2];
  let best = { d: 0, mat: "" };
  for (const mat of groupsOf(m).keys())
    for (const [a, b, c] of trisOf(m, mat)) {
      const k = (b[i]! - a[i]!) * (c[j]! - a[j]!) - (c[i]! - a[i]!) * (b[j]! - a[j]!);
      if (Math.abs(k) < 1e-9) continue;
      const v = ((p - a[i]!) * (c[j]! - a[j]!) - (c[i]! - a[i]!) * (q - a[j]!)) / k;
      const w = ((b[i]! - a[i]!) * (q - a[j]!) - (p - a[i]!) * (b[j]! - a[j]!)) / k;
      if (v < 0 || w < 0 || v + w > 1) continue;
      const d = sign * (a[axis]! + v * (b[axis]! - a[axis]!) + w * (c[axis]! - a[axis]!));
      if (d > best.d) best = { d, mat };
    }
  return best;
}
const side = (m: MeshBuilder, s: number, u: number, y: number) => reach(m, 2, s, s * u, y);
/** A UIC wagon number's check digit: the digits doubled and single by turns from the right. */
function checkDigit(digits: string): number {
  const sum = [...digits].reverse().reduce((n, ch, i) => {
    const d = Number(ch) * (i % 2 === 0 ? 2 : 1);
    return n + Math.floor(d / 10) + (d % 10);
  }, 0);
  return (10 - (sum % 10)) % 10;
}

const BODIES = { box: coveredWagon(), beer: coveredWagon({ body: "beer" }), sliding: coveredWagon({ body: "sliding" }) };

describe("every covered wagon", () => {
  for (const [body, m] of Object.entries(BODIES)) {
    it(`${body}: keeps within 16,000 triangles and its distant model within 100`, () => {
      expect(m.triangleCount()).toBeGreaterThan(12_000);
      expect(m.triangleCount()).toBeLessThanOrEqual(16_000);
      const far = coveredWagonLod({ body }).triangleCount();
      expect(far).toBeGreaterThanOrEqual(50);
      expect(far).toBeLessThanOrEqual(100);
    });
    it(`${body}: keeps within the 3.1 m loading gauge, door gear and all`, () => {
      const z = corners(m).map((c) => c[2]!);
      expect(Math.max(...z)).toBeLessThanOrEqual(1.55);
      expect(Math.min(...z)).toBeGreaterThanOrEqual(-1.55);
    });
    it(`${body}: has the real length over the buffers and stands on the rail`, () => {
      const p = corners(m), x = p.map((c) => c[0]!);
      const head = body === "sliding" ? 8.26 : 7.01;
      expect(Math.max(...x)).toBeCloseTo(head, 2);
      expect(Math.min(...x)).toBeCloseTo(-head, 2);
      expect(Math.min(...p.map((c) => c[1]!))).toBeCloseTo(0, 4);
      expect(Math.max(...p.map((c) => Math.abs(c[2]!)))).toBeLessThan(1.65);
    });
  }
  it("carries its photographed number with a valid check digit", () => {
    for (const b of [Z_NUMBER, LP_NUMBER, ZAZ_NUMBER]) {
      const digits = b.lines.map(([a]) => a).join("").replace(/\D/g, "");
      expect(digits).toHaveLength(12);
      expect(checkDigit(digits.slice(0, 11)), digits).toBe(Number(digits[11]));
    }
  });
});

describe("the Z: a Gbgkks with grain flaps", () => {
  const m = BODIES.box, D = Z_DIMS;
  it("stands on two axles 8.00 m apart behind guards with leaf springs", () => {
    expect(D.axle * 2).toBe(8);
    for (const s of [1, -1]) for (const g of [-1, 1]) {
      expect(side(m, s, g * 4, 0.45).mat).toBe("axleBox");
      expect(side(m, s, g * 4 + 0.22, 0.805).mat).toBe("leaf");
      expect(side(m, s, g * 4 + 0.25, 0.4).mat).toBe("guard");
    }
  });
  it("has ten bays between posts that run down below the sheet", () => {
    for (const s of [1, -1]) for (const k of [-4, -3, -2, 2, 3, 4]) {
      const u = k * D.bay;
      expect(side(m, s, u, 2.1).d - side(m, s, u + 0.17, 2.1).d).toBeGreaterThan(0.05);
      expect(side(m, s, u, 1.1).d).toBeGreaterThan(1.45);
    }
  });
  it("has the door with its flap, roller bar and yellow levers, and the hood over its rail reaching out to the loading gauge", () => {
    for (const s of [1, -1]) {
      expect(side(m, s, 0.07, 2.6).d).toBeCloseTo(D.hw + 0.065, 3);
      expect(side(m, s, 3, 3.45).d).toBeCloseTo(D.hw + 0.148, 3);
      expect(side(m, s, 5.5, 3.45).d).toBeLessThan(D.hw + 0.06);
    }
    expect(corners(m, "yellow").filter((c) => c[1]! > 1.4 && c[1]! < 1.7).length).toBeGreaterThan(0);
  });
  it("has an arched roof over the eaves with the gallery along it", () => {
    for (const s of [1, -1]) expect(Math.max(...corners(m, "roof").map((c) => s * c[2]!))).toBeCloseTo(1.44, 3);
    expect(Math.max(...Z_ROOF.map(([, y]) => y))).toBe(D.top);
    expect(reach(m, 1, 1, 0, 0.626).d).toBeGreaterThan(4.05);
    expect(reach(m, 1, 1, 5, 0.3).d).toBeLessThan(3.96);
  });
  it("has two channel posts on each end", () => {
    for (const e of [1, -1]) for (const z of [-0.44, 0.44]) expect(reach(m, 0, e, z, 2.5).d).toBeCloseTo(D.body + 0.16, 2);
  });
});

describe("the Lp: a refrigerated Ibbhps", () => {
  const m = BODIES.beer, D = LP_DIMS;
  it("is ribbed level along the sides and across the ends, without posts", () => {
    for (const s of [1, -1]) for (const y of [2.965, 2.215]) {
      expect(side(m, s, -3, y).d - side(m, s, -3, y - 0.0625).d).toBeCloseTo(0.02, 2);
      expect(side(m, s, -5.9, y).d).toBeCloseTo(side(m, s, -3, y).d, 3);
    }
    expect(D.ribs).toHaveLength(16);
  });
  it("has the plug door proud of the wall with the star lock", () => {
    for (const s of [1, -1]) {
      expect(side(m, s, 0.5, 2.6).d).toBeCloseTo(D.hw + 0.05, 2);
      expect(side(m, s, 0.08, 1.63).mat).toBe("rail");
    }
  });
  it("has the hatch bay and the platform at the rear end only", () => {
    expect(reach(m, 0, -1, 0, 3.95).d).toBeLessThan(D.body - 0.1);
    expect(reach(m, 0, 1, 0, 3.95).d).toBeGreaterThan(D.body - 0.05);
    expect(reach(m, 0, -1, 0.5, 2.53).d).toBeGreaterThan(D.body + 0.4);
    expect(reach(m, 0, 1, 0.5, 2.53).d).toBeLessThan(D.body + 0.05);
  });
  it("has four ventilators on its crown", () => {
    for (const [x, z] of [[-0.38, 0.3], [0.14, 0.3], [-0.12, -0.3], [0.4, -0.3]]) expect(reach(m, 1, 1, x!, z!).d).toBeGreaterThan(4.25);
    expect(Math.max(...LP_ROOF.map(([, y]) => y))).toBeLessThan(4.2);
  });
});

describe("the Zaz: a Taes with a sliding roof", () => {
  const m = BODIES.sliding, D = ZAZ_DIMS;
  it("runs on two bogies with plate frames and leaf springs", () => {
    for (const s of [1, -1]) for (const g of [-1, 1]) for (const d of [-1, 1]) {
      expect(side(m, s, g * D.bogie + d, 0.45).mat).toBe("axleBox");
      expect(side(m, s, g * D.bogie + d + 0.2, 0.76).mat).toBe("leaf");
    }
  });
  it("has two roof halves, the rear one standing higher and lapping over the front", () => {
    const rear = reach(m, 1, 1, -4, 0.8).d, front = reach(m, 1, 1, 4, 0.8).d;
    expect(rear - front).toBeCloseTo(ZAZ_LIFT, 2);
  });
  it("has the double braces leaning to the door, and the hood over four bays and both door leaves", () => {
    for (const s of [1, -1]) {
      for (const g of [-1, 1]) expect(side(m, s, g * 4.47, 2.28).d - side(m, s, g * 4.15, 2.5).d).toBeGreaterThanOrEqual(0.0);
      for (const u of [-5.1, 0, 5.1]) expect(side(m, s, u, 3.47).d).toBeCloseTo(D.hw + 0.17, 2);
      expect(side(m, s, -6.9, 3.47).d).toBeLessThan(D.hw + 0.08);
    }
  });
  it("has the platform at both ends, its railing at the front", () => {
    const top = (e: number) => Math.max(...corners(m).filter((c) => e * c[0]! > D.body).map((c) => c[1]!));
    expect(top(1)).toBeGreaterThan(4.3);
    expect(top(-1)).toBeLessThan(3.8);
  });
});
