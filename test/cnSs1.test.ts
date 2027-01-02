// The CR SS1's tubular pilot (generator/cnSs1Gear.ts, docs/models/china-locos.md "The SS1's body"):
// it hangs from the skirt's foot over a deep blade, as on SS1 008. A regression test: the
// pilot once stopped 0.34 m under the body, its tubes floating in the air, with only a 7 cm plate,
// and then stood 0.5 m out under the coupler instead of under the body.
import { describe, expect, it } from "vitest";
import { crSs1 } from "../generator/cnSs1";
import { FOOT } from "../generator/cnSs1Body";
import { PILOT_TUBES } from "../generator/cnSs1Gear";

interface Node { id: string; min?: number[]; max?: number[]; material?: string; children?: Node[] }
const leaves = (n: Node): Node[] => (n.children && n.children.length ? n.children.flatMap(leaves) : [n]);

describe("the CR SS1's pilot", () => {
  const nodes = leaves(crSs1().sourceTree("test", "Test").root as Node).filter((n) => /\/pilot\//.test(n.id));
  const part = (name: string): Node[] => { const own = nodes.filter((n) => n.id.includes(`/pilot/${name}/`)); expect(own.length, name).toBeGreaterThan(0); return own; };

  it("is drawn at both ends", () => {
    expect(nodes.filter((n) => n.max![0]! > 9).length).toBeGreaterThan(0);
    expect(nodes.filter((n) => n.min![0]! < -9).length).toBeGreaterThan(0);
  });

  it("reaches up into the skirt's foot, no gap under the body", () => {
    expect(FOOT).toBeLessThan(0.6);
    expect(Math.max(...part("posts").map((n) => n.max![1]!))).toBeGreaterThanOrEqual(FOOT);
    expect(Math.max(...part("tubes").map((n) => n.max![1]!))).toBeGreaterThan(FOOT - 0.03);
    expect(Math.min(...part("posts").map((n) => n.min![1]!))).toBeLessThan(0.245);
  });

  it("stands under the body, its posts and tubes not out under the coupler", () => {
    for (const n of [...part("posts"), ...part("tubes")]) expect(Math.max(Math.abs(n.min![0]!), Math.abs(n.max![0]!))).toBeLessThanOrEqual(9.95);
  });

  it("has three tubes over a deep blade near the rail", () => {
    expect(PILOT_TUBES.length).toBe(3);
    const front = part("blade").filter((n) => n.min![0]! > 0);
    expect(Math.max(...front.map((n) => n.max![1]!)) - Math.min(...front.map((n) => n.min![1]!))).toBeGreaterThanOrEqual(0.15);
    expect(Math.min(...front.map((n) => n.min![1]!))).toBeLessThanOrEqual(0.12);
    expect(Math.max(...front.map((n) => n.max![2]!)) - Math.min(...front.map((n) => n.min![2]!))).toBeGreaterThan(2);
  });
});
