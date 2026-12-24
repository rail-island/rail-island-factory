// A model's JS file carries its own design, not its family (generator/lazyModule.ts,
// docs/models/js-format.md).
import { describe, expect, it } from "vitest";
import { transform } from "esbuild";
import { pureConstants } from "../generator/lazyModule";

const bundled = async (source: string): Promise<string> =>
  (await transform(pureConstants(source), { loader: "ts", format: "esm", minify: true, treeShaking: true })).code;

describe("pureConstants", () => {
  // Regression: `const RAJ = wagonOf({...})` kept every sibling in one wagon's file.
  it("lets an unused worked-out constant go, and all it names", async () => {
    const code = await bundled(`
      const make = (n: number) => ({ n, tag: "sibling" });
      const SIBLING = make(1);
      const MORE = [...[SIBLING], { ...SIBLING }] as const;
      const LENGTH: number = MORE.length * 2;
      export const mine = () => "mine";`);
    expect(code).toContain("mine");
    expect(code).not.toContain("sibling");
  });

  it("keeps a used constant's value, evaluated once, and statements that run", () => {
    const source = pureConstants(`
      let calls = 0;
      const make = (n) => { calls += 1; return { n }; };
      const A = make(2), B = { ...A, m: [A.n, -A.n] };
      const table = new Map();
      for (const k of ["x", "y"]) table.set(k, k + k);
      return { A, B, calls, y: table.get("y"), same: B.n === A.n };`);
    expect(new Function(source)()).toEqual({ A: { n: 2 }, B: { n: 2, m: [2, -2] }, calls: 1, y: "yy", same: true });
  });

  it("leaves plain values and functions as they are written", () => {
    const source = `const K = 3;\nconst f = (x) => g(x.y);\nexport const T = { a: [1, 2], b: "c" };\nlet n = f(1);\n`;
    expect(pureConstants(source)).toBe(source);
  });
});
