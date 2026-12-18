// The TypeScript-to-C++ transpiler (tools/cpp-transpile): the tree designs transpile
// without an unsupported construct, and the tuple rule refuses what a value copy would
// change. The C++ build is compared with the TypeScript one in cppCompare.test.ts
// (full suite). Docs: docs/guide/cpp-transpiler.md.
import path from "node:path";
import { describe, expect, it } from "vitest";
import { CppTranspiler, TranspileError } from "../tools/cpp-transpile/transpile.ts";
import { TREE_IDS, transpileDesigns } from "../tools/cpp-transpile/main.ts";

const ROOT = path.resolve(__dirname, "..");
const FIXTURES = path.join(ROOT, "test", "fixtures", "cpp");

function transpileFixtures(names: string[]): string {
  const t = new CppTranspiler(FIXTURES, path.join(ROOT, "tsconfig.json"));
  return t.transpile([{ source: "tuples.ts", names }]).source;
}

// one program per test: building the checker is most of a fixture's time
describe("cpp transpiler: tuples are values", () => {
  it("writes a fresh local tuple in place, and one declared in the loop that writes it", () => {
    const src = transpileFixtures(["freshLocal", "perPass"]);
    expect(src).toContain("rif::Tup<double, 3> v = rif::Tup<double, 3>{{0.0, 0.0, 0.0}};");
  });
  it("refuses writes into a parameter or shared tuple, and a whole use before the writes end", () => {
    let error: unknown;
    try {
      transpileFixtures(["writesParam", "writesShared", "escapesThenWrites"]);
    } catch (e) {
      error = e;
    }
    expect(error).toBeInstanceOf(TranspileError);
    const lines = (error as Error).message.split("\n").slice(1);
    expect(lines).toHaveLength(3);
    expect(lines[0]).toContain("not a fresh local"); // writesParam
    expect(lines[1]).toContain("not a fresh local"); // writesShared
    expect(lines[2]).toContain("used whole before its element writes end"); // escapesThenWrites
  });
});

describe("cpp transpiler: the tree designs", () => {
  it("transpiles every tree design at every level", () => {
    const out = transpileDesigns(TREE_IDS, path.join(ROOT, "export", "cpp-test"));
    expect(TREE_IDS.length).toBe(13);
    expect(out.modules).toContain("treeKit.ts");
    expect(out.modules).not.toContain("meshBuilder.ts");
    for (const s of out.selected) expect(s.fns.every((f) => f !== null)).toBe(true);
  });
});
