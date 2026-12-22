// The bus stop types on the strip they stand on (generator/sets/busStop.ts).
import { describe, expect, it } from "vitest";
import { FITS, MIN_STRIP, REACH, TYPES, buildSide, type SideBox, type StopFit } from "../generator/sets/busStop.ts";
import { SIDEWALKS } from "../generator/sets/roadType.ts";

const INNER = 6.6;
/** The narrowest strip of each fit: a gravel edge or narrow sidewalk, a normal one, a wide one. */
const STRIP: Record<StopFit, number> = { pole: 1.4, slim: 3.4, full: 5.4 };
const site = (fit: StopFit, sign: "bus" | "tram" = "bus") => ({ fit, inner: INNER, outer: INNER + STRIP[fit], sign });
const span = (b: SideBox, k: "x" | "y" | "z"): [number, number] => {
  const size = { x: b.sx, y: b.sy, z: b.sz }, turn = Math.abs(b.roll ?? 0);
  const half = k === "x" ? size.x / 2 : k === "y" ? (size.y * Math.cos(turn) + size.z * Math.sin(turn)) / 2 : (size.z * Math.cos(turn) + size.y * Math.sin(turn)) / 2;
  return [b[k] - half, b[k] + half];
};
const overlap = (a: SideBox, b: SideBox): boolean => (["x", "y", "z"] as const).every((k) => {
  const [p, q] = [span(a, k), span(b, k)];
  return Math.min(p[1], q[1]) - Math.max(p[0], q[0]) > 1e-6;
});

describe("bus stops", () => {
  it("fits the sidewalk sizes", () => {
    expect(MIN_STRIP).toEqual({ slim: SIDEWALKS.normal, full: SIDEWALKS.wide });
  });

  for (const type of TYPES) for (const fit of FITS) {
    it(`${type}, ${fit}: stands on its strip and nothing but the flag leaves it`, () => {
      const { boxes, level } = buildSide(type, site(fit));
      expect(boxes.some((b) => b.material === "pavement")).toBe(false);
      for (const b of boxes) {
        const [near, far] = span(b, "z"), [back, ahead] = span(b, "x");
        expect(far).toBeLessThanOrEqual(INNER + STRIP[fit] + 1e-9);
        // the flag may hang over the roadway, no lower than a bus's mirrors and by under half a stud
        if (near < INNER) {
          expect(near).toBeGreaterThan(INNER - 0.45);
          expect(span(b, "y")[0]).toBeGreaterThan(3.4);
        }
        expect(back).toBeGreaterThanOrEqual(-REACH.behind);
        expect(ahead).toBeLessThanOrEqual(REACH.ahead);
      }
      // the way past a shelter: a stud of free sidewalk between the kerb stone and it
      for (const b of boxes) if (span(b, "x")[1] < -0.7) expect(span(b, "z")[0]).toBeGreaterThanOrEqual(INNER + 1.3);
      for (const g of level) for (const i of g.supports) expect(g.parts).toContain(i);
      if (fit === "pole" || type === "pole") expect(boxes.every((b) => span(b, "x")[0] > -0.7)).toBe(true);
      else expect(boxes.some((b) => b.sx > 5 && b.y > 3), "a roof overhead").toBe(true);
    });
  }

  it("stands the waiting room level as one house, on a plinth", () => {
    for (const fit of ["slim", "full"] as const) {
      const { boxes, level } = buildSide("walled", site(fit));
      expect(level).toHaveLength(1);
      const [house] = level, own = new Set(house!.parts), plinth = boxes[house!.supports[0]!]!;
      expect(house!.supports).toHaveLength(1);
      // all of it but the pole, which stands by itself; no wall reaches past the plinth
      boxes.forEach((b, i) => expect(own.has(i)).toBe(span(b, "x")[1] < -0.7));
      for (const i of house!.parts) if (span(boxes[i]!, "y")[0] < 0) for (const axis of ["x", "z"] as const) {
        expect(span(boxes[i]!, axis)[0]).toBeGreaterThanOrEqual(span(plinth, axis)[0]);
        expect(span(boxes[i]!, axis)[1]).toBeLessThanOrEqual(span(plinth, axis)[1]);
      }
    }
  });

  it("hangs the sign beside the pole: the pole runs through nothing", () => {
    for (const type of TYPES) for (const sign of ["bus", "tram"] as const) {
      const { boxes } = buildSide(type, site("pole", sign));
      const pole = boxes.find((b) => b.round && b.sy > 4)!;
      for (const b of boxes.filter((o) => o.material === "sign" || o.material === "frame")) expect(overlap(pole, b), `${type} ${sign}`).toBe(false);
    }
  });

  it("shows a bus or a tram on both faces", () => {
    const faces = (sign: "bus" | "tram") => buildSide("shelter", site("pole", sign)).boxes.filter((b) => b.material === "sign" && b.y > 3.4 && b.sx < 0.05);
    for (const sign of ["bus", "tram"] as const) expect(faces(sign).filter((b) => b.x > 0)).toHaveLength(faces(sign).length / 2);
    expect(faces("bus").map((b) => [b.y, b.z, b.sy, b.sz])).not.toEqual(faces("tram").map((b) => [b.y, b.z, b.sy, b.sz]));
  });

  it("draws an unknown type as the glass shelter", () => {
    expect(buildSide("future", site("full"))).toEqual(buildSide("shelter", site("full")));
  });
});
