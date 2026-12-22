// What tells the CP 3400 from other electric units: its face, cab window, roof edges and gangway ends
// (docs/models/recognisable-trains.md).
import { describe, expect, it } from "vitest";
import { cp3400, CP3400_END_LENGTH, CP3400_RECESS, CP3400_ROOF_EDGE } from "../generator/cp3400";
import { collectTriangles, parseGlb, type Tri } from "../generator/glbTriangles";

const tris = (v?: Record<string, string>): Tri[] => { const { json, bin } = parseGlb(cp3400(v).toGlb("t") as never); return collectTriangles(json, bin); };
const TIP = CP3400_END_LENGTH / 2;
const points = (ts: Tri[], ...mats: string[]) => ts.filter((t) => mats.includes(t.material!)).flatMap((t) => t.p);
const xs = (ps: ReadonlyArray<readonly number[]>) => ps.map((p) => p[0]!);

describe("the CP 3400 end car", () => {
  const ts = tris();
  const face = ts.filter((t) => t.p.every((p) => p[0]! > TIP - 1.4));
  /** The mask's half width near a height, on the faces looking forward. */
  const maskAt = (y: number) => Math.max(...face.filter((t) => t.n[0]![0]! > 0.6 && t.material === "mask").flatMap((t) => [0, 1, 2].flatMap((i) => {
    const [a, b] = [t.p[i]!, t.p[(i + 1) % 3]!];
    return (a[1]! - y) * (b[1]! - y) < 0 ? [Math.abs(a[2]! + ((y - a[1]!) / (b[1]! - a[1]!)) * (b[2]! - a[2]!))] : [];
  })));

  it("widens its black mask from the foot between the lamps to the brow", () => {
    expect(maskAt(1.52)).toBeGreaterThan(0.6);
    expect(maskAt(1.52)).toBeLessThan(0.85);
    expect(maskAt(2.16)).toBeGreaterThan(1.0);
    expect(maskAt(3.16)).toBeGreaterThan(1.18);
    expect(maskAt(3.16)).toBeLessThan(1.3);
  });

  it("puts the chin ahead of the mask and leans the face back over a metre", () => {
    const front = (y0: number, y1: number) => Math.max(...xs(face.flatMap((t) => t.p).filter((p) => p[1]! > y0 && p[1]! < y1 && Math.abs(p[2]!) > 0.7 && Math.abs(p[2]!) < 1.2)));
    expect(front(1.2, 1.36) - front(1.5, 1.75)).toBeGreaterThan(0.05);
    expect(front(1.2, 1.36) - front(3.5, 3.6)).toBeGreaterThan(0.8);
  });

  it("holds its coupler in an open recess, no skin across it", () => {
    const { hw, y } = CP3400_RECESS;
    const inside = (p: readonly number[]) => Math.abs(p[2]!) < hw - 0.05 && p[1]! > y[0] + 0.05 && p[1]! < y[1] - 0.05;
    const skin = face.filter((t) => ["skirtG", "yellow", "mask", "recess"].includes(t.material!) && t.p.some((p) => p[0]! > TIP - 0.4));
    expect(skin.filter((t) => inside([0, 1, 2].map((k) => (t.p[0]![k]! + t.p[1]![k]! + t.p[2]![k]!) / 3)))).toEqual([]);
    // the coupler's cone reaches the coupling plane
    expect(Math.max(...xs(points(ts, "couplerG")))).toBeCloseTo(TIP, 1);
  });

  it("ends its bumper in a rear edge leaning forward to a rounded foot, closed behind", () => {
    const rear = (y0: number, y1: number) => TIP - 0.2 - Math.min(...xs(face.filter((t) => t.material === "skirtG").flatMap((t) => t.p).filter((p) => p[1]! >= y0 && p[1]! <= y1 && Math.abs(p[2]!) > 1.1)));
    expect(rear(0.84, 0.87) - rear(0.35, 0.37)).toBeGreaterThan(0.1);
    expect(rear(0.35, 0.37) - rear(0.16, 0.18)).toBeGreaterThan(0.08);
    // the closing wall faces back between the two rear edges
    expect(face.some((t) => t.material === "skirtD" && t.n[0]![0]! < -0.8 && t.p.some((p) => p[2]! > 1.1) && t.p.some((p) => p[2]! < -1.1))).toBe(true);
  });

  it("lights two round head lamps outside two tail lamps, at the front only", () => {
    const [head, tail] = [points(ts, "lampHead"), points(ts, "lampRed")];
    for (const ps of [head, tail]) { expect(ps.length).toBeGreaterThan(0); expect(Math.min(...xs(ps))).toBeGreaterThan(TIP - 1); }
    expect(Math.min(...head.map((p) => Math.abs(p[2]!)))).toBeGreaterThan(Math.max(...tail.map((p) => Math.abs(p[2]!))));
  });

  it("raises grey edges along the roof over the deck between them", () => {
    const edge = points(ts, "roofG").filter((p) => p[0]! < TIP - 5);
    expect(Math.max(...edge.map((p) => p[1]!))).toBeCloseTo(CP3400_ROOF_EDGE[1], 2);
    expect(Math.min(...edge.map((p) => Math.abs(p[2]!)))).toBeGreaterThan(0.9);
  });

  it("closes its inner end with a grey wall and bellows, no window band or yellow across it", () => {
    const back = ts.filter((t) => t.n[0]![0]! < -0.9 && t.p.every((p) => p[0]! < -TIP + 0.3 && p[1]! > 1 && p[1]! < 3.4));
    const bare = (m: string) => back.filter((t) => t.material === m && t.p.every((p) => p[0]! < -TIP + 0.24));
    expect(bare("yellow")).toEqual([]);
    expect(bare("band")).toEqual([]);
    expect(back.some((t) => t.material === "bellowsD")).toBe(true);
    expect(ts.some((t) => t.material === "endWall")).toBe(true);
  });
});

describe("the CP 3400 unit", () => {
  it("stands the two end cars' air conditioning at different distances from their cabs", () => {
    const ts = tris({ unit: "train", cars: "4" }), end = 33.4;
    const box = points(ts, "fairing").filter((p) => p[1]! > 4.1);
    const from = (sd: number) => Math.min(...box.map((p) => end - sd * p[0]!));
    expect(Math.abs(from(1) - from(-1))).toBeGreaterThan(2);
  });
});
