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
      const fixed = nodes.filter((n) => !n.id.startsWith("roof-equipment/pantographs/") && !n.id.startsWith("dc-pantographs/"));
      expect(Math.max(...fixed.map((n) => n.max![1]))).toBeLessThanOrEqual(4.26);
      expect(Math.max(...nodes.map((n) => n.max![1]))).toBeLessThanOrEqual(6.5);
      // the wheel treads: 1.25 m wheels on the rail, 1.435 m gauge, pivots 9.5 m and wheelbase 3.0 m apart
      const treads = nodes.filter((n) => n.id.startsWith("bogies/") && n.material === "steel" && Math.abs(n.max![1] - n.min![1] - 1.25 * Math.cos(Math.PI / 20)) < 0.002);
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

  it("paints each livery's own marks: the CD emblems, the lamp grille, the cab colours", () => {
    const ids = (livery: string) => leaves(vectron({ livery }).sourceTree("v", "v").root);
    const ec = ids("cdEurocity"), rj = ids("regiojet"), white = ids("cdWhite");
    expect(ec.filter((n) => n.id.startsWith("emblems/front/") || n.id.startsWith("emblems/rear/")).length).toBeGreaterThan(0);
    // the Eurocity's side emblem in navy on the white behind the reader's left cab door, "Ceske drahy" after it
    for (const sd of ["right", "left"]) {
      const em = ec.filter((n) => n.id.startsWith(`emblems/${sd}/`));
      expect(em.length, sd).toBeGreaterThan(0);
      expect(new Set(em.map((n) => n.material)), sd).toEqual(new Set(["navy"]));
      expect(ec.some((n) => n.id.startsWith(`wordmark/${sd}/`) && n.material === "navy"), sd).toBe(true);
    }
    expect(white.some((n) => n.id.startsWith("emblems/right/"))).toBe(true);
    expect(white.some((n) => n.id.startsWith("emblems/front/"))).toBe(false);
    expect(rj.some((n) => n.id.startsWith("emblems/"))).toBe(false);
    // the Eurocity's nose emblem in the middle over the V, its number right of it
    const nose = ec.filter((n) => n.id.startsWith("emblems/front/") && n.min);
    const zs = [Math.min(...nose.map((n) => n.min![2])), Math.max(...nose.map((n) => n.max![2]))];
    expect(Math.abs(zs[0]! + zs[1]!)).toBeLessThan(0.02);
    // the V between the two halves of the grille: 0.2 m wide at the foot, 0.5 m at the top
    const stripeZ = (k: number) => ec.filter((n) => n.id.startsWith(`front-cab/grille-stripe-left-${k}/`) && n.min).map((n) => Math.min(Math.abs(n.min![2]), Math.abs(n.max![2])));
    expect(Math.min(...stripeZ(1))).toBeCloseTo(0.1, 1);
    expect(Math.min(...stripeZ(5))).toBeLessThan(0.27);
    // ten stripes a nose, white on the navy, black on the yellow
    const stripes = (ns: LeafNode[]) => ns.filter((n) => n.id.startsWith("front-cab/grille-stripe-"));
    expect(new Set(stripes(ec).map((n) => n.id.split("/")[1])).size).toBe(10);
    expect(new Set(stripes(ec).map((n) => n.material))).toEqual(new Set(["white"]));
    expect(new Set(stripes(rj).map((n) => n.material))).toEqual(new Set(["black"]));
    // the Eurocity's navy cab sections and the RegioJet's white cab caps, both ends, both sides
    for (const [ns, name] of [[ec, "cab-white-1"], [ec, "cab-white-3"], [ec, "cab-navy-1"], [ec, "cab-navy-3"], [rj, "cab-cap"]] as const)
      for (const sd of ["right-side", "left-side"])
        for (const end of ["front", "rear"]) expect(ns.some((n) => n.id.startsWith(`sides/${sd}/${name}-${end}/`)), `${name} ${sd} ${end}`).toBe(true);
  });

  it("paints the Eurocity in three continuous bands, light blue, the white strip and navy along the cant", () => {
    const ec = leaves(vectron({ livery: "cdEurocity" }).sourceTree("v", "v").root);
    expect(ec.some((n) => n.id.includes("/wave"))).toBe(false);
    // each side, cab to cab: light blue from the frame to 2.55 m, the white strip to 3.5 m, navy to the roof
    for (const sd of ["side-left", "side-right"]) {
      const bands = ec.filter((n) => n.id.startsWith(`body/shell/${sd}/band-`)).map((n) => [n.material, n.min![1], n.max![1]]);
      expect(bands, sd).toEqual([["frame", 1.3, 1.42], ["skyBlue", 1.42, 2.55], ["white", 2.55, 3.5], ["navy", 3.5, 4]]);
    }
    // the white strip runs round the corners into the nose's white at the lamps (1.58 - 2.15 m), under the grille's navy field
    for (const end of ["front", "rear"]) {
      const bands = ec.filter((n) => n.id.startsWith(`body/shell/${end}/band-`)).map((n) => [n.material, n.min![1], n.max![1]]);
      expect(bands, end).toEqual([["frame", 1.3, 1.42], ["skyBlue", 1.42, 1.58], ["white", 1.58, 2.15], ["navy", 2.15, 4]]);
      expect(ec.some((n) => n.id.startsWith(`${end}-cab/grille-field/`) && n.material === "navy"), end).toBe(true);
    }
    // the white strip's sweep down to the nose's corner lies under the navy's (a later layer lies further out)
    const sweep = (name: string) => ec.filter((n) => n.id.startsWith(`sides/right-side/${name}-front/`));
    for (const i of [1, 2, 3]) {
      expect(sweep(`cab-white-${i}`).every((n) => n.material === "white"), `white ${i}`).toBe(true);
      expect(sweep(`cab-navy-${i}`).every((n) => n.material === "navy"), `navy ${i}`).toBe(true);
    }
  });

  it("draws the class 383 freight liveries: four pantographs, their bands, grille slots and marks", () => {
    const ids = (livery: string) => leaves(vectron({ livery }).sourceTree("v", "v").root);
    const cargo = ids("cdCargo383"), metrans = ids("metrans383"), ec = ids("cdEurocity");
    for (const ns of [cargo, metrans]) {
      // the inboard DC pair folded at |x| 1.9 m, its knees toward the middle, besides the AC pair
      for (const [name, sign] of [["front", 1], ["rear", -1]] as const) {
        const heads = ns.filter((n) => n.id.startsWith(`dc-pantographs/${name}/head/`) && n.material === "carbon");
        expect(heads, name).toHaveLength(2);
        for (const h of heads) {
          expect(h.max![1]).toBeLessThan(4.7);
          expect(sign * h.min![0]).toBeGreaterThan(0.5);
          expect(sign * h.max![0]).toBeLessThan(3.6);
        }
      }
      // black slots behind the grille's bars on both noses
      for (const end of ["front", "rear"])
        for (const sd of ["left", "right"]) expect(ns.some((n) => n.id.startsWith(`${end}-cab/grille-slots-${sd}/`) && n.material === "slot"), `${end} ${sd}`).toBe(true);
    }
    expect(ec.some((n) => n.id.startsWith("dc-pantographs/"))).toBe(false);
    // CD Cargo: light blue to the cab door window's foot on the sides and to just under the windscreen's on the ends, dark blue above
    for (const [part, edge] of [["side-left", 2.6], ["side-right", 2.6], ["front", 2.45], ["rear", 2.45]] as const) {
      const bands = cargo.filter((n) => n.id.startsWith(`body/shell/${part}/band-`)).map((n) => [n.material, n.min![1], n.max![1]]);
      expect(bands, part).toEqual([["frame", 1.3, 1.42], ["cargoLight", 1.42, edge], ["cargoBlue", edge, 4]]);
    }
    expect(new Set(cargo.filter((n) => n.id.startsWith("front-cab/grille-stripe-")).map((n) => n.material))).toEqual(new Set(["white"]));
    for (const sd of ["right", "left"]) {
      expect(cargo.some((n) => n.id.startsWith(`emblems/${sd}/`) && n.material === "white"), sd).toBe(true);
      expect(cargo.some((n) => n.id.startsWith(`wordmark/${sd}/`) && n.material === "white"), sd).toBe(true);
    }
    // Metrans: silver, the name panel on both sides, "METRANS" in navy after the navy and red bars, HHLA on the noses, black digits
    expect(new Set(metrans.filter((n) => n.id.startsWith("body/shell/side-right/band-")).map((n) => n.material))).toEqual(new Set(["frame", "silver"]));
    for (const sd of ["right", "left"]) {
      expect(metrans.some((n) => n.id.startsWith(`sides/${sd}-side/name-panel/`) && n.material === "panelGrey"), sd).toBe(true);
      expect(new Set(metrans.filter((n) => n.id.startsWith(`wordmark/${sd}/`)).map((n) => n.material)), sd).toEqual(new Set(["mtNavy", "red"]));
    }
    for (const end of ["front", "rear"]) {
      // the HHLA logo is the second wordmark (its scope numbered after the first)
      expect(metrans.some((n) => n.id.startsWith(`wordmark-2/${end}/`) && n.material === "hhlaWhite"), end).toBe(true);
      expect(metrans.some((n) => n.id.startsWith(`${end}-cab/hhla-plate/`) && n.material === "hhlaBlue"), end).toBe(true);
    }
    // the running numbers in black on the silver: the kit's digit material ("white") is dark in this livery only
    expect(VECTRON_LIVERIES.metrans383.palette.white.color).toBe("#1e1f21");
    expect(metrans.some((n) => n.id.startsWith("front-cab/number/") && n.material === "white")).toBe(true);
  });

  it("stays within the distant model's budget in every livery", () => {
    for (const livery of LIVERIES) expect(vectronLod({ livery }).triangleCount(), livery).toBeLessThanOrEqual(100);
  });
});
