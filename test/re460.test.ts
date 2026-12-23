// The SBB Re 460's own body (generator/re460.ts, docs/models/switzerland-trains.md
// "The Re 460's body"): its running number, the emblem on the side's ribs and the nose's rake.
import { describe, expect, it } from "vitest";
import { RE460_NUMBER, sbbRe460 } from "../generator/re460";
import { EMBLEM, re460Emblem, RIBS } from "../generator/re460Body";

function checkDigit(six: string): number {
  let sum = 0;
  [...six].reverse().forEach((d, i) => { const p = Number(d) * (i % 2 === 0 ? 2 : 1); sum += Math.floor(p / 10) + (p % 10); });
  return (10 - (sum % 10)) % 10;
}

describe("SBB Re 460", () => {
  it("carries a valid running number", () => {
    const m = /^(\d{3}) (\d{3})-(\d)$/.exec(RE460_NUMBER)!;
    expect(m).not.toBeNull();
    expect(checkDigit(m[1]! + m[2]!)).toBe(Number(m[3]));
  });

  it("draws the emblem as three full bars and rows of three pieces closing in, the same both ways", () => {
    const all = re460Emblem();
    expect(all.length).toBe(3 + 10 * 3);
    const row = (i: number) => all.filter((p) => p.rib === i);
    const width = (i: number) => Math.max(...row(i).map((p) => p.x[1])) - Math.min(...row(i).map((p) => p.x[0]));
    const mid = (RIBS.n - 1) / 2;
    for (let i = 0; i < RIBS.n; i++) {
      expect(row(i).length).toBe(Math.abs(i - mid) <= 1 ? 1 : 3);
      expect(width(i)).toBeCloseTo(width(RIBS.n - 1 - i));
      for (const p of row(i)) expect(row(i).some((q) => Math.abs(q.x[0] + p.x[1] - 2 * EMBLEM.x) < 1e-9)).toBe(true);
      if (i < mid) expect(width(i)).toBeLessThan(width(i + 1));
    }
  });

  it("leans its nose back: the roof's front far behind the bumper", () => {
    const pos = sbbRe460().positions();
    let roofFront = 0, beamFront = 0;
    for (let i = 0; i < pos.length; i += 3) {
      const [x, y] = [pos[i]!, pos[i + 1]!];
      if (y > 4.05 && y < 4.2 && Math.abs(pos[i + 2]!) < 0.5) roofFront = Math.max(roofFront, x);
      if (y > 1.6 && y < 1.7) beamFront = Math.max(beamFront, x);
    }
    expect(beamFront - roofFront).toBeGreaterThan(1.8);
  });

  it("hangs a dark apron under each end, down to the plough's edge", () => {
    const pos = sbbRe460().positions();
    for (const e of [-1, 1]) {
      let low = Infinity;
      for (let i = 0; i < pos.length; i += 3) {
        const x = e * pos[i]!;
        if (x > 7.9 && x < 8.6) low = Math.min(low, pos[i + 1]!);
      }
      expect(low, `end ${e}`).toBeLessThan(0.4);
    }
  });
});
