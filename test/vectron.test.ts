import { describe, it, expect } from "vitest";
import { VECTRON_DESIGNS, VECTRON_LIVERIES, VECTRON_PARAMS, vectron, vectronLod } from "../generator/vectron.ts";
import { collectTriangles, parseGlb } from "../generator/glbTriangles.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";
import { RAIL_COLLECTOR_TOP } from "../generator/collector.ts";

function leaves(n: TreeNode): LeafNode[] {
  return isLeaf(n) ? [n] : n.children.flatMap(leaves);
}
/** The CSD / DB scheme `ABC DEF-G`: from the right, weights 2, 1, 2, ...; digit sums; to the next ten. */
const valid = (number: string): boolean => {
  const digits = [...number.replace(/\D/g, "")].map(Number);
  const sum = digits.slice(0, 6).reverse().reduce((a, d, i) => a + (i % 2 === 0 ? ((2 * d) % 10) + Math.floor((2 * d) / 10) : d), 0);
  return /^\d{3} \d{3}-\d$/.test(number) && (10 - (sum % 10)) % 10 === digits[6];
};

const LIVERIES = Object.keys(VECTRON_LIVERIES);

describe("Siemens Vectron", () => {
  it("is one design with the Czech operators' liveries, CD Eurocity first", () => {
    expect(VECTRON_DESIGNS.map((d) => d.id)).toEqual(["proc-vehicle-vectron"]);
    expect(VECTRON_PARAMS[0]!.default).toBe("cdEurocity");
    expect(LIVERIES).toEqual(["cdEurocity", "regiojet", "cdWhite", "cdCargo383", "metrans383"]);
    expect(VECTRON_DESIGNS[0]!.catalog).toMatchObject({ category: "Rail vehicles", group: "loco", traction: "electric" });
    expect(VECTRON_DESIGNS[0]!.game).toMatchObject({ weight: 89, power: 6400, maxspeed: 200 });
    // the freight operators' own class 383 are the 160 km/h package of the same 6.4 MW locomotive
    expect(VECTRON_DESIGNS[0]!.game!.variants).toEqual([
      { params: { livery: "cdCargo383" }, maxspeed: 160 },
      { params: { livery: "metrans383" }, maxspeed: 160 },
    ]);
  });

  it("carries the photographed units' valid running numbers", () => {
    const numbers = Object.values(VECTRON_LIVERIES).map((l) => l.number);
    expect(numbers).toEqual(["193 298-7", "193 205-2", "193 574-1", "383 004-9", "383 409-0"]);
    for (const n of numbers) expect(valid(n), n).toBe(true);
  });

  for (const livery of LIVERIES)
    it(`${livery}: length, running gear, envelope, budget and pantographs`, () => {
      const mesh = vectron({ livery });
      expect(mesh.triangleCount()).toBeLessThanOrEqual(16000);
      const { json, bin } = parseGlb(mesh.toGlb("t"));
      const tris = collectTriangles(json, bin);
      const nodes = leaves(mesh.sourceTree("proc-vehicle-vectron", "Siemens Vectron").root);
      const xs = tris.flatMap((t) => t.p.map((p) => p[0]));
      expect(Math.max(...xs)).toBeCloseTo(18.98 / 2, 5);
      expect(Math.min(...xs)).toBeCloseTo(-18.98 / 2, 5);
      expect(Math.min(...tris.flatMap((t) => t.p.map((p) => p[1])))).toBeCloseTo(0, 5);
      const z = tris.flatMap((t) => t.p.map((p) => p[2]));
      expect(Math.max(...z) - Math.min(...z)).toBeLessThanOrEqual(3.1);
      expect(Math.max(...z) + Math.min(...z)).toBeCloseTo(0, 5);
      // the body and its fixed roof equipment within 4.25 m (the published height, collectors down)
      const fixed = nodes.filter((n) => !n.id.startsWith("roof-equipment/pantographs/") && !n.id.startsWith("roof-equipment/dc-pantographs/"));
      expect(Math.max(...fixed.map((n) => n.max![1]))).toBeLessThanOrEqual(4.26);
      expect(Math.max(...nodes.map((n) => n.max![1]))).toBeLessThanOrEqual(6.5);
      // the wheel treads: 1.25 m wheels on the rail, 1.435 m gauge, pivots 9.5 m and wheelbase 3.0 m apart
      const treads = nodes.filter((n) => n.id.startsWith("bogies/") && n.material === "tyre" && Math.abs(n.max![1] - n.min![1] - 1.25 * Math.cos(Math.PI / 20)) < 0.002);
      expect(treads).toHaveLength(8);
      const axles = [...new Set(treads.map((n) => ((n.min![0] + n.max![0]) / 2).toFixed(3)))].map(Number).sort((a, b) => a - b);
      expect(axles).toEqual([-6.25, -3.25, 3.25, 6.25]);
      for (const n of treads) {
        expect(n.min![1]).toBeCloseTo(0, 5);
        expect(Math.min(Math.abs(n.min![2]), Math.abs(n.max![2]))).toBeCloseTo(0.665, 4);
      }
      // two single-arm collectors: the rear (-X) raised to the contact wire, the front folded, level strips
      const heads = (name: string) => nodes.filter((n) => n.id.startsWith(`roof-equipment/pantographs/${name}/head/`) && n.material === "carbon");
      const rear = heads("rear-pantograph"), front = heads("front-pantograph");
      expect(rear).toHaveLength(2);
      expect(front).toHaveLength(2);
      for (const h of [...rear, ...front]) expect(h.max![1] - h.min![1]).toBeCloseTo(0.05, 5);
      expect(Math.max(...rear.map((n) => n.max![1]))).toBeCloseTo(RAIL_COLLECTOR_TOP, 3);
      expect(Math.max(...front.map((n) => n.max![1]))).toBeLessThan(4.9);
      for (const n of rear) expect(n.max![0]).toBeLessThan(0);
      for (const n of front) expect(n.min![0]).toBeGreaterThan(0);
    });

  const ids = (livery: string) => leaves(vectron({ livery }).sourceTree("v", "v").root);
  const mats = (ns: LeafNode[], prefix: string) => new Set(ns.filter((n) => n.id.startsWith(prefix)).map((n) => n.material));

  it("carries four pantographs in every livery: the DC pair folded inboard of the AC pair, knees to the middle", () => {
    for (const livery of LIVERIES)
      for (const [name, sign] of [["front", 1], ["rear", -1]] as const) {
        const heads = ids(livery).filter((n) => n.id.startsWith(`roof-equipment/dc-pantographs/${name}/head/`) && n.material === "carbon");
        expect(heads, `${livery} ${name}`).toHaveLength(2);
        for (const h of heads) {
          expect(h.max![1]).toBeLessThan(4.7);
          expect(Math.min(sign * h.min![0], sign * h.max![0])).toBeGreaterThan(2);
          expect(Math.max(sign * h.min![0], sign * h.max![0])).toBeLessThan(5);
        }
      }
  });

  it("paints the Eurocity in three continuous areas and letters its sides", () => {
    const ec = ids("cdEurocity");
    for (const sd of ["right", "left"]) {
      const area = (k: number) => ec.filter((n) => n.id.startsWith(`body/sides/${sd}/area-${k}/`));
      expect([1, 2, 3].map((k) => area(k)[0]!.material)).toEqual(["skyBlue", "white", "navy"]);
      expect(Math.max(...area(1).map((n) => n.max![1]))).toBeCloseTo(2.4, 5);
      expect(Math.max(...area(2).map((n) => n.max![1]))).toBeCloseTo(3.08, 5);
      expect(mats(ec, `lettering/${sd}/emblem`)).toEqual(new Set(["navy"]));
      expect(mats(ec, `lettering/${sd}/wordmark`)).toEqual(new Set(["skyBlue"]));
      expect(mats(ec, `lettering/${sd}/slogan`)).toEqual(new Set(["navy"]));
    }
    // the sweeps go on round the corners of both noses
    for (const end of ["front", "rear"]) {
      expect(mats(ec, `${end}-cab/nose/skin/sweep-1`)).toEqual(new Set(["white"]));
      expect(mats(ec, `${end}-cab/nose/skin/sweep-2`)).toEqual(new Set(["skyBlue"]));
      const em = ec.filter((n) => n.id.startsWith(`${end}-cab/nose/fittings/emblem`) && n.min);
      expect(Math.abs(Math.min(...em.map((n) => n.min![2])) + Math.max(...em.map((n) => n.max![2])))).toBeLessThan(0.05);
    }
  });

  it("gives each other livery its own paint, louvres and marks", () => {
    const [rj, white, cargo, metrans] = [ids("regiojet"), ids("cdWhite"), ids("cdCargo383"), ids("metrans383")] as const;
    const louvre = (ns: LeafNode[]) => mats(ns, "front-cab/nose/fittings/grille-louvres");
    expect([louvre(rj), louvre(white), louvre(cargo), louvre(metrans)]).toEqual([["yellow"], ["white"], ["white"], ["silver"]].map((x) => new Set(x)));
    // RegioJet's dark dome between the white shoulders
    expect(mats(rj, "front-cab/nose/skin/dome")).toEqual(new Set(["dome"]));
    expect(rj.some((n) => n.id.startsWith("lettering/right/lessor") && n.material === "ell")).toBe(true);
    // the photographed 193 574 has a plain side: only the number on the frame
    expect(white.filter((n) => n.id.startsWith("lettering/right/") && !n.id.startsWith("lettering/right/number"))).toEqual([]);
    for (const sd of ["right", "left"]) {
      expect(mats(cargo, `body/sides/${sd}/area`)).toEqual(new Set(["cargoLight", "cargoBlue"]));
      // the two-colour mark: a navy C and a white D
      expect(mats(cargo, `lettering/${sd}/cargo-mark-c`)).toEqual(new Set(["cargoNavy"]));
      expect(mats(cargo, `lettering/${sd}/cargo-mark-d`)).toEqual(new Set(["white"]));
      expect(mats(cargo, `lettering/${sd}/wordmark`)).toEqual(new Set(["white"]));
      expect(mats(metrans, `body/sides/${sd}/area`)).toEqual(new Set(["silver"]));
      expect(mats(metrans, `lettering/${sd}/name-panel`)).toEqual(new Set(["panelWhite", "panelGrey"]));
      expect(mats(metrans, `lettering/${sd}/wordmark`)).toEqual(new Set(["mtNavy", "red"]));
    }
    for (const end of ["front", "rear"]) {
      expect(mats(metrans, `${end}-cab/nose/fittings/hhla`)).toEqual(new Set(["hhlaBlue", "hhlaWhite"]));
      expect(mats(metrans, `${end}-cab/nose/fittings/number`)).toEqual(new Set(["ink"]));
    }
  });

  it("stays within the distant model's budget in every livery", () => {
    for (const livery of LIVERIES) expect(vectronLod({ livery }).triangleCount(), livery).toBeLessThanOrEqual(100);
  });
});
