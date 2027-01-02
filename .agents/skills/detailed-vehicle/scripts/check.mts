// Ten views and the geometry checks of one design (detailed-vehicle skill), from a checkout root:
//   pnpm exec tsx .agents/skills/detailed-vehicle/scripts/check.mts <id> <outPrefix> [paramsJson]
// Prints the triangle counts and the budget (road, or 16,000 a rail car), the size, coplanar overlaps (flicker) and places where the
// inside of a face is seen from outside (holes); writes -f34, -f34left, -front, -rear, -r34, -r34left,
// -side, -sideleft, -top and -lod PNGs.
import fs from "node:fs";
import path from "node:path";
const R = process.cwd();
const pngjs: any = (await import(path.join(R, "node_modules/pngjs/lib/png.js"))).default;
const PNG = pngjs.PNG ?? pngjs;
const { DESIGNS, toGlb } = await import(path.join(R, "generator/generate.ts"));
const { renderGlbThumb } = await import(path.join(R, "generator/renderGlbThumb.ts"));
const { streetBudgetOf } = await import(path.join(R, "generator/triangleBudget.ts"));
const { findCoplanarOverlaps } = await import(path.join(R, "generator/coplanar.ts"));
const { collectTriangles, parseGlb, triBounds } = await import(path.join(R, "generator/glbTriangles.ts"));
const { insideSeen } = await import(path.join(R, "test/collision.ts"));
const [id, out, pj] = process.argv.slice(2);
const d = DESIGNS.get(id!);
if (!d || !out) throw new Error("usage: check.mts <id> <outPrefix> [paramsJson]");
const params = pj ? JSON.parse(pj) : undefined;
const m = d.build(params), low = d.buildLod(params);
const glb = toGlb(id!, m), lod = toGlb(id!, low);
const g = parseGlb(glb);
const tris = collectTriangles(g.json, g.bin);
const { min, max } = triBounds(tris);
console.log(id, "exterior", m.exteriorTriangleCount(), "of", d.catalog?.category === "Rail vehicles" && d.catalog.group !== "tram" ? 16_000 * Math.max(1, m.rig?.sections?.length ?? 1) : streetBudgetOf(m), "interior", m.interiorTriangleCount(), "lod", low.triangleCount());
console.log("length", (max[0] - min[0]).toFixed(3), "width", (max[2] - min[2]).toFixed(3), "top", max[1].toFixed(3));
const flat = [...findCoplanarOverlaps(glb), ...findCoplanarOverlaps(lod)];
console.log("coplanar overlaps", flat.length, JSON.stringify(flat.slice(0, 5)));
let holes = 0, low1 = 0;
for (const dir of [[0, 0.4, 1], [0, 0.4, -1], [0.6, 0.4, 1], [-0.6, 0.4, -1], [0.6, 0.6, -1], [-0.6, 0.6, 1], [1, 0.1, 0.05], [-1, 0.1, 0.05]]) {
  const seen = insideSeen(tris.map((t: any) => t.p), dir, 0.04);
  holes += seen.length;
  low1 += seen.filter((p: number[]) => p[1]! < 1.1).length;
  if (seen.length) console.log("  inside seen along", dir.join(","), seen.length, seen.slice(0, 3).map((p: number[]) => p.map((v) => v.toFixed(2)).join(",")).join(" ; "));
}
console.log("holes", holes, "of them below 1.1 m (running gear)", low1);
fs.mkdirSync(path.dirname(out), { recursive: true });
const [x0, x1] = [min[0], max[0]];
const near = Math.min(6.5, x1 - x0);
const shot = (n: string, b: Uint8Array, o: any) => fs.writeFileSync(`${out}-${n}.png`, PNG.sync.write(renderGlbThumb(b, 640, o)));
shot("f34", glb, { xRange: [x1 - near, x1 + 0.3], view: [1, 0.2, 0.95] });
shot("f34left", glb, { xRange: [x1 - near, x1 + 0.3], view: [1, 0.2, -0.95] });
shot("front", glb, { xRange: [x1 - 3, x1 + 0.3], view: [1, 0.02, 0.01] });
shot("rear", glb, { xRange: [x0 - 0.3, x0 + 3], view: [-1, 0.02, 0.01] });
shot("r34", glb, { xRange: [x0 - 0.3, x0 + near], view: [-1, 0.2, 0.95] });
shot("r34left", glb, { xRange: [x0 - 0.3, x0 + near], view: [-1, 0.2, -0.95] });
shot("side", glb, { view: [0.01, 0.02, 1] });
shot("sideleft", glb, { view: [0.01, 0.02, -1] });
shot("top", glb, { view: [0.01, 1, 0.01] });
shot("lod", lod, { view: [1, 0.3, 0.95] });
