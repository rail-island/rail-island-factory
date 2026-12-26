// The TypeScript-to-C++ transpiler (tools/cpp-transpile): the tree designs transpile
// without an unsupported construct, and the tuple rule refuses what a value copy would
// change. The C++ build is compared with the TypeScript one in cppCompare.test.ts
// (full suite), the runtime's string-to-number conversion with Number(), and its
// regular expressions and case mapping with JavaScript's.
// Docs: docs/guide/cpp-transpiler.md.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { describe, expect, it } from "vitest";
import { CppTranspiler, TranspileError } from "../tools/cpp-transpile/transpile.ts";
import { TREE_IDS, transpileDesigns } from "../tools/cpp-transpile/main.ts";

const ROOT = path.resolve(__dirname, "..");
const FIXTURES = path.join(ROOT, "test", "fixtures", "cpp");

function transpileFixtures(names: string[], source = "tuples.ts"): string {
  const t = new CppTranspiler(FIXTURES, path.join(ROOT, "tsconfig.json"));
  const r = t.transpile([{ source, names }]);
  return [r.header, ...r.parts].join("\n");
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
  it("refuses a tuple tested for truthiness, and accepts the read guarded by the array's length", () => {
    expect(() => transpileFixtures(["mergesRuns"])).toThrow(/unsupported constructs \(1\):\n.*a tuple tested for truthiness/);
    expect(transpileFixtures(["mergesRunsByLength"])).toContain("rif::Opt<rif::Tup<double, 3>> last");
  });
});

describe("cpp transpiler: module rules", () => {
  it("makes module state a build writes per thread and resets it per build; keeps read-only tables shared", () => {
    const src = transpileFixtures(["cached", "paletteSize", "view"], "modules.ts");
    // written by cached(): a cache, a WeakMap and a counter
    expect(src).toContain("extern thread_local rif::Map<rif::Str, rif::Arr<double>*>* CACHE;");
    expect(src).toMatch(/extern thread_local rif::Map<[^>]+>\* SEEN;/);
    expect(src).toContain("extern thread_local double calls;");
    expect(src).toMatch(/void resetState\(\) \{\n {2}CACHE = /);
    expect(src).toContain("void resetBuildState() {\n  rif::clearConvMemo();\n  m_modules::resetState();\n}");
    // only read: built once and shared
    expect(src).toContain("extern rif::Map<rif::Str, double>* TABLE;");
    expect(src).toContain("extern rif::Rec<Spec*>* BASE;");
  });
  it("keeps a literal that spreads a record a record, and converts an absent array to null", () => {
    const src = transpileFixtures(["cached", "paletteSize", "view"], "modules.ts");
    expect(src).toContain("extern rif::Rec<Spec*>* palette;");
    expect(src).toContain("rif::convArr<Narrow*>(s->list,");
  });
  it("spreads a Partial of the same shape field by field, keeping the literal's value where a field is absent", () => {
    const src = transpileFixtures(["withLivery"], "modules.ts");
    expect(src).toMatch(/if \(!rif::isNullish\((_s\d+)->colour\)\) _obj\d+->colour = \1->colour;/);
    expect(src).not.toMatch(/\*_obj\d+ = \*_s\d+;/);
  });
  it("stops an optional chain at its first nullish link, the links after it included", () => {
    const src = transpileFixtures(["firstTrailerKind"], "modules.ts");
    expect(src).toMatch(/if \(rif::isNullish\((_o\d+)\)\) return \{\}; return \1->kind; \}\(\) == rif::Str\("logs"\)/);
  });
  it("refuses a Set or Map keyed by a union of object types, which C++ would copy into one struct", () => {
    expect(() => transpileFixtures(["dropsBoth"], "modules.ts")).toThrow(/a Set or Map keyed by a union of object types \(Piece \| Pane\)/);
  });
  it("refuses an object identity taken from a union of object types, which C++ merged into one struct", () => {
    expect(() => transpileFixtures(["keysOf"], "modules.ts")).toThrow(/an object identity taken from a union of object types/);
  });
  it("tests typeof and Array.isArray through a union nested in a union", () => {
    const src = transpileFixtures(["wallKind", "wallBands"], "modules.ts");
    expect(src).toContain("((wall).isB() && ((wall).b).isA())");
    expect(src).toContain("((wall).isB() && ((wall).b).isB())");
    expect(src).toContain("return (((wall).isB() && ((wall).b).isA()) ? 1.0 : 0.0);");
  });
  it("converts a merged literal's struct to a record with only the keys it has", () => {
    const src = transpileFixtures(["liveryPalette"], "modules.ts");
    expect(src).toMatch(/if \(!rif::isNullish\(_s->roof\)\) _r\d+->set\(rif::Str\("roof"\), /);
  });
  it("converts a union to its member by the tag when the other member converts too", () => {
    const src = transpileFixtures(["hoodMat"], "modules.ts");
    expect(src).toMatch(/return (_u\d+)\.isB\(\) \? \1\.b : /);
  });
  it("leaves the named keys out of an object rest of a record", () => {
    const src = transpileFixtures(["withoutSystem"], "modules.ts");
    expect(src).toMatch(/if \(_k != rif::Str\("system"\)\) _rest\d+->set\(_k, _v\);/);
  });
  it("walks a string's code points in for-of", () => {
    const src = transpileFixtures(["letterCount"], "modules.ts");
    expect(src).toMatch(/_i\d+ \+= rif::charLen\(_it\d+, _i\d+\)\)/);
    expect(src).toMatch(/rif::Str ch = rif::codePointAt\(/);
  });
  it("runs a module's top-level statements in its init, in order", () => {
    const src = transpileFixtures(["stepsAndNames"], "modules.ts");
    const init = src.slice(src.indexOf("void init() {"));
    const at = (needle: string) => init.indexOf(needle);
    expect(at("STEPS = ")).toBeGreaterThanOrEqual(0);
    expect(at("NAMED = ")).toBeGreaterThanOrEqual(0);
    expect(at("rif::push(m_modules::STEPS, i * 0.5);")).toBeGreaterThan(at("STEPS = "));
    expect(at('m_modules::NAMED->set(rif::Str("b"), 2.0);')).toBeGreaterThan(at("NAMED = "));
  });
  it("discards a bare value used as a statement through (void), never as `Type(&name);`", () => {
    // worldTramsEurope's `void lrv;` wrote `rif::Fn<...>(&m_worldTramShapes::lrv);`, which
    // C++ reads as the declaration of a reference (the most vexing parse): Clang refuses it
    const src = transpileFixtures(["keptAlive"], "modules.ts");
    expect(src).not.toMatch(/[{;]\s*rif::Fn<[^;]*>\(&[\w:]+\);/);
    expect(src).toMatch(/\(void\)\(rif::Fn<rif::Arr<double>\*\(double\)>\(&m_modules::keptShape\)\);/);
    expect(src).toMatch(/\(void\)\(rif::Fn<double\(double, double\)>\(/);
    // `undefined` is written `{}`: as a statement it is `(void)0`, not a GNU `({})`
    expect(src).toContain("  (void)(x);\n  (void)0;\n");
  });
  it("refuses a write into an array converted from another element type, which C++ copied", () => {
    // loadPart.ts pushed its steps into `inside.parts` read as the core's part type: lost
    expect(() => transpileFixtures(["pushesIntoCopy"], "modules.ts")).toThrow(/unsupported constructs \(1\):\n.*push\(\) into parts, an array converted from inside\.parts: C\+\+ made it a copy/);
  });
  it("refuses a default for a value that may be null, which C++ would apply to the null too", () => {
    // lodBlock's `{ top = side }` drew the top of every block given `top: null`
    expect(() => transpileFixtures(["blockFaces"], "modules.ts")).toThrow(/unsupported constructs \(1\):\n.*a default for a value that may be null.*top = side/);
    expect(transpileFixtures(["blockFacesFalse"], "modules.ts")).toContain("blockFacesFalse");
  });
  it("refuses a strict test against null of a value that may also be undefined", () => {
    // worldBusDetail's `fin.bumper === null` took an absent bumper for none
    expect(() => transpileFixtures(["bumperOrDefault"], "modules.ts")).toThrow(/unsupported constructs \(1\):\n.*a strict test against null or undefined of a value that may be either/);
  });
  it("reads a record's key and an array's index as possibly absent where `??` or `=== undefined` tests it", () => {
    // alpineHut.ts `EMBED[mat] ?? 0`: a missing key read as NaN in C++, never nullish
    const src = transpileFixtures(["embedOf"], "modules.ts");
    expect(src).toContain('rif::isNullish(rif::get(m_modules::EMBED, mat))');
    expect(src).toMatch(/rif::orElse\(rif::get\(m_modules::EMBED, mat\), 0\.0\)|auto _n\d+ = rif::get\(m_modules::EMBED, mat\)/);
    expect(src).toMatch(/rif::atOpt\(list, i\)/);
    expect(src).not.toContain("rif::getOr(m_modules::EMBED");
  });
  it("refuses a null test of a value typed as never null, which C++ holds as a plain number", () => {
    // lodKit.ts cells(): `bounds[i - 1]!` of a (number | null)[] lost its null markers
    expect(() => transpileFixtures(["cellEdge"], "modules.ts")).toThrow(/unsupported constructs \(1\):\n.*a null test of a value typed as never null or undefined/);
  });
  it("compares two optional numbers with their presence", () => {
    // busBody.ts drawShell merged a doorway's cells into the wall's: `last.door === door`
    // compared the values alone, and an absent door read as door 0
    expect(transpileFixtures(["sameDoor"], "modules.ts")).toMatch(/rif::optEq\(last->door, door\)/);
  });
  it("converts one object to the same struct once a build, so identity holds", () => {
    // frCiwl.ts gave one hood literal to both ends of a CarbodySpec: two copies made
    // `n === s.rear` false at the rear, and the front's stations went to the wrong end
    const src = transpileFixtures(["endFlips"], "modules.ts");
    expect(src).toMatch(/_obj\d+->front = (conv_\d+_\d+)\(hood\); _obj\d+->rear = \1\(hood\);/);
    expect(src).toMatch(/void\*& slot = rif::tlConvMemo\[rif::ConvKey\{s, &tag\}\];\n {2}if \(slot\) return/);
  });
  it("converts a union to a union arm by arm, keeping the arm that needs no conversion", () => {
    // blockKit.ts handed fillRun a placement callback returning `{ skipTo, party } | boolean`:
    // the adapter converted the object arm only, and every `true` came back as an empty object
    const src = transpileFixtures(["placedCount"], "modules.ts");
    expect(src).not.toMatch(/\(_f\d+\(a0\)\)\.a\)/);
    expect(src).toMatch(/_u(\d+)\.isA\(\) \? rif::Union<S_skipTo_party\*, bool>\(rif::Union<S_skipTo_party\*, bool>\(conv_\d+_\d+\(_u\1\.a\)\)\) : _u\1\.isB\(\) \? rif::Union<S_skipTo_party\*, bool>\(rif::Union<S_skipTo_party\*, bool>\(_u\1\.b\)\)/);
  });
  it("reads an array pattern's element that may lie past the end as possibly absent", () => {
    // shinkansen.ts cab windows: `[d0, d1, y0, y1, side]` over 4- and 5-tuples read a NaN
    // side from a 4-tuple, present, so every window without a side was skipped
    expect(transpileFixtures(["sidesOf"], "modules.ts")).toMatch(/rif::Opt<double> side = rif::atOpt\(_v\d+, 2\);/);
  });
  it("spreads `a ?? b` arm by arm, copying the fields of a the pair's narrower type lacks", () => {
    // lodUnits.ts coachBody spread `o.front ?? volumeEnd(...)`, typed `{ tip, setback }`:
    // the given end's windscreens were dropped from every multiple unit's distant model
    const src = transpileFixtures(["endOf"], "modules.ts");
    expect(src).toMatch(/if \(!rif::isNullish\(_n\d+\)\) \{ \{ auto\* (_s\d+) = _n\d+; if \(\1\) \{ _obj\d+->tip = \1->tip; if \(!rif::isNullish\(\1->windows\)\) _obj\d+->windows = \1->windows; \} \} \} else \{/);
  });
  it("spreads a union field only where the source has one", () => {
    // shinkansen.ts leadSeries spread `{ ...s, ...s.leadEnd }`: the lead end's empty
    // `endPantograph` union overwrote the series' "lead", and the CD 640 lost its pantograph
    const src = transpileFixtures(["leadOf"], "modules.ts");
    expect(src).toMatch(/\{ auto\* (_s\d+) = lead; if \(\1\) \{ if \(\1->len\.has\) _obj\d+->len = \1->len\.v; if \(!rif::isNullish\(\1->pan\)\) _obj\d+->pan = \1->pan; \} \}/);
  });
  it("compares an array element with its presence, so one past the end equals nothing", () => {
    // shinkansen.ts carLod kept bogie i where `trucks[i] !== false`: a third bogie past the
    // two-element list read false in C++, and the NS DDZ's distant mBk lost its middle bogie
    expect(transpileFixtures(["keptTrucks"], "modules.ts")).toContain("return !rif::optEq(rif::atOpt(trucks, i), false);");
  });
  it("keeps a cache of plain numbers from build to build, with the rows made where they are stored", () => {
    // cnCrh380am.ts recomputed every depth of its nose at every build, which JavaScript does once
    const src = transpileFixtures(["depthAt", "looseAt", "cached"], "modules.ts");
    expect(src).toContain("  DEPTHS = rif::keptOr(DEPTHS);");
    expect(src).toMatch(/DEPTHS->set\(y, \(row = rif::Map<double, double>::makeKept\(\)\)\)/);
    // a row made elsewhere, a key that is a string: each dies with the build's arena
    expect(src).toMatch(/  LOOSE = rif::Map<double, rif::Map<double, double>\*>::make\(\);/);
    expect(src).toMatch(/  CACHE = rif::Map<rif::Str, rif::Arr<double>\*>::make\(\);/);
  });
  it("writes an array's length, and refuses it on an array C++ copied", () => {
    // sets/busStop.ts: `o.level.length = groups` came out as a write to a member function
    expect(transpileFixtures(["cutBack"], "modules.ts")).toContain("rif::setLen(a, n);");
    expect(() => transpileFixtures(["cutsCopy"], "modules.ts")).toThrow(/a length write into parts, an array converted from inside\.parts/);
  });
  it("takes `x!` of a type parameter as that parameter", () => {
    // oldTownHouses.ts `thin`: `T & {}` became an empty struct, which did not compile
    const src = transpileFixtures(["halfOf"], "modules.ts");
    expect(src).not.toContain("S_empty");
    expect(src).toMatch(/double k\) -> T_T \{/);
  });
  it("assigns a call's tuple to several targets", () => {
    expect(transpileFixtures(["heights"], "modules.ts")).toMatch(/auto (_da\d+) = m_modules::windowOf\(n\); o->min_? = rif::Opt<double>\(\1\.d\[0\]\); o->max_? = rif::Opt<double>\(\1\.d\[1\]\);/);
  });
  it("evaluates a spread call after the arguments before it", () => {
    expect(transpileFixtures(["inOrder"], "modules.ts")).toMatch(/double (_a\d+) = [^;]*step\(1\.0\); double (_a\d+) = 0\.0; auto (_sp\d+) = [^;]*pairOf\(1\.0\); return [^;]*four\(\1, \2, \3\.d\[0\], \3\.d\[1\]\)/);
  });
  it("holds a short array of numbers only read by index on the stack", () => {
    const src = transpileFixtures(["crossX"], "modules.ts");
    expect(src).toMatch(/rif::Tup<double, 3> u = rif::Tup<double, 3>\{\{/);
    expect(src).toContain("u.d[1] * v.d[2] - u.d[2] * v.d[1]");
    // written, or used whole: still an array
    expect(src).toContain("rif::Arr<double>* written");
    expect(src).toContain("rif::Arr<double>* whole");
  });
  it("takes the `unknown` a type guard tests as the guard's type, or absent", () => {
    // sets/blockType.ts `okH`: the value was dropped as an `unknown`, and the test refused
    const src = transpileFixtures(["heightOr"], "modules.ts");
    expect(src).toMatch(/\(rif::Opt<double> n\) -> bool \{\s*return .*\(n\)\.has.*rif::isFinite\(/);
    expect(src).toMatch(/ok\(o->min_?\)/);
  });
  it("converts an object a call just made without the memo, and one that is held with it", () => {
    // cabNose.ts put 300,000 of its scan's queries in the memo for one TGV M, a third of the build
    const src = transpileFixtures(["askNew", "askHeld"], "modules.ts");
    expect(src).toMatch(/answer\(conv_\d+_\d+_fresh\(m_modules::asked\(u\)\)\)/);
    expect(src).toMatch(/answer\(conv_\d+_\d+\(q\)\)/);
  });
  it("refuses a downcast to a type with fields the value's struct does not hold", () => {
    // blockKit.ts `middle`: the tower and landmark blocks' candidates lost their design, and the build crashed
    expect(() => transpileFixtures(["firstWidth"], "modules.ts")).toThrow(/unsupported constructs \(1\):\n.*a downcast to FullLot: C\+\+ holds the value as Lot, without width/);
  });
  it("keeps only the live branch of `NATIVE ? a : b`, and nothing the other one reaches", () => {
    // deIce2Nose.ts: the JS-only scan cache came along, whose generic Map cast C++ does not take
    const src = transpileFixtures(["nativeSpread", "nativeValue"], "modules.ts");
    expect(src).not.toMatch(/jsOnly|JS_ONLY|jsCache/);
    expect(src).toContain("double twice = size * 2.0;");
  });
  it("refuses `this` cast to a structural type, which C++ would copy", () => {
    expect(() => transpileFixtures(["castsThis"], "modules.ts")).toThrow(/unsupported constructs \(1\):\n.*`this` cast to a structural type: C\+\+ copies the object/);
  });
});

describe("cpp transpiler: the tree designs", () => {
  it("transpiles every tree design at every level", () => {
    const out = transpileDesigns(TREE_IDS, path.join(ROOT, "export", "cpp-test"));
    expect(TREE_IDS.length).toBe(13);
    expect(out.modules).toContain("treeKit.ts");
    expect(out.modules).not.toContain("meshBuilder.ts");
    // high, low and coarse; no tree has a max level
    for (const s of out.selected) expect(s.fns.map((f) => f !== null)).toEqual([true, true, true, false]);
  });
});

const hasCompiler = (() => {
  try {
    execFileSync(process.env.CXX ?? "g++", ["--version"], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
})();

describe("cpp runtime: rif::toNumber is Number()", () => {
  // strtod, not std::from_chars (absent from Apple's libc++ before macOS 26): a sign
  // after a leading plus, a partial parse, overflow and underflow as JavaScript has them
  const cases = ["0", "-0", "5", "5.", ".5", "-.5", "+1.5", "1e3", "1E-3", "1e", "1e+", "--1", "-+1", "++1", "+-1", "+",
    "1-2", "1.2.3", ".", "-", "e5", "5.e3", "1e400", "-1e400", "1e-400", "-1e-320", "0.1", "123456789012345678901234",
    "  42  ", "", "Infinity", "-Infinity", "0x1f", "0b101", "1_000", "NaN"];
  it.skipIf(!hasCompiler)("converts every case to the same double as Number()", () => {
    const dir = path.join(ROOT, "export", "cpp-runtime-test");
    fs.mkdirSync(dir, { recursive: true });
    const exe = path.join(dir, "to_number");
    const runtime = path.join(ROOT, "tools", "cpp-transpile", "runtime");
    execFileSync(process.env.CXX ?? "g++", ["-std=c++20", "-O0", "-ffp-contract=off", "-fno-fast-math", "-Wall", "-Wextra", "-I", runtime,
      "-o", exe, path.join(FIXTURES, "toNumber_main.cpp"), path.join(runtime, "rif", "runtime.cpp"), path.join(runtime, "rif", "jsmath.cpp")]);
    const out = execFileSync(exe, { input: cases.join("\n") + "\n", encoding: "utf8" }).trim().split("\n");
    expect(out).toHaveLength(cases.length);
    const bits = (d: number) => {
      const v = new DataView(new ArrayBuffer(8));
      v.setFloat64(0, d);
      return v.getBigUint64(0).toString(16).padStart(16, "0");
    };
    cases.forEach((s, i) => {
      const js = Number(s);
      const view = new DataView(new ArrayBuffer(8));
      view.setBigUint64(0, BigInt(`0x${out[i]}`));
      const cpp = view.getFloat64(0);
      if (Number.isNaN(js)) expect(cpp, JSON.stringify(s)).toBeNaN();
      else expect(out[i], JSON.stringify(s)).toBe(bits(js));
    });
  }, 120_000);
});

describe("cpp runtime: tables (a container made at module load is frozen during a build; a -0 key is +0)", () => {
  // woods.ts kept its planters in a map closed over at load time: the second build
  // read the first build's planters from a freed arena and crashed
  it.skipIf(!hasCompiler)("throws on a write from a build, allows load-time and build-owned writes", () => {
    const dir = path.join(ROOT, "export", "cpp-runtime-test");
    fs.mkdirSync(dir, { recursive: true });
    const exe = path.join(dir, "frozen");
    const runtime = path.join(ROOT, "tools", "cpp-transpile", "runtime");
    execFileSync(process.env.CXX ?? "g++", ["-std=c++20", "-O0", "-ffp-contract=off", "-fno-fast-math", "-Wall", "-Wextra", "-I", runtime,
      "-o", exe, path.join(FIXTURES, "frozen_main.cpp"), path.join(runtime, "rif", "runtime.cpp"), path.join(runtime, "rif", "jsmath.cpp")]);
    const out = execFileSync(exe, { encoding: "utf8" }).trim().split("\n");
    expect(out).toEqual(["ok", "ok", "frozen", "frozen", "frozen", "frozen", "frozen", "frozen", "ok", "ok", "plus0 1", "kept 200 199.5", "frozen", "reused", "nested 7"]);
  }, 120_000);
});

describe("cpp runtime: rif::jsmath is V8's Math", () => {
  // fdlibm as V8 has it: the platform libm rounds the last bit otherwise (a church's pointed
  // arch drew its apex at -2.2e-16 with glibc's acos, at 4.4e-16 in Node)
  it.skipIf(!hasCompiler)("gives V8's bits for the ported functions over random and edge inputs", () => {
    const dir = path.join(ROOT, "export", "cpp-runtime-test");
    fs.mkdirSync(dir, { recursive: true });
    const exe = path.join(dir, "jsmath");
    const runtime = path.join(ROOT, "tools", "cpp-transpile", "runtime");
    execFileSync(process.env.CXX ?? "g++", ["-std=c++20", "-O2", "-ffp-contract=off", "-fno-fast-math", "-Wall", "-Wextra", "-I", runtime,
      "-o", exe, path.join(FIXTURES, "jsmath_main.cpp"), path.join(runtime, "rif", "jsmath.cpp")]);
    const hex = (d: number) => {
      const v = new DataView(new ArrayBuffer(8));
      v.setFloat64(0, d);
      return v.getBigUint64(0).toString(16).padStart(16, "0");
    };
    // a fixed generator: the same inputs on every run
    let seed = 20261218;
    const rnd = () => ((seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) / 2 ** 32);
    const unit = [0, -0, 1, -1, 0.5, -0.5, 0.975, -0.975, 1e-9, -1e-30, 1.0000000000000002, NaN, 0.375, 1 - 4.6 / 7.36];
    const wide = [0, -0, 1, -1, 0.5, 2, 10, -10, 700, 709.8, -745.2, -746, 1e-10, Infinity, -Infinity, NaN, Math.LN2 / 2, Math.LN2 * 1.5];
    const cases: Array<[string, number, number?]> = [];
    for (const x of unit) for (const op of ["asin", "acos"]) cases.push([op, x]);
    for (const x of wide) for (const op of ["exp", "sin", "cos", "atan"]) cases.push([op, x]);
    for (let i = 0; i < 4000; i++) {
      const u = rnd() * 2 - 1;
      cases.push(["asin", u], ["acos", u], ["exp", (rnd() - 0.5) * 60], ["sin", (rnd() - 0.5) * 100], ["cos", (rnd() - 0.5) * 100], ["atan", (rnd() - 0.5) * 20]);
      cases.push(["atan2", rnd() - 0.5, rnd() - 0.5], ["pow", rnd() * 4, (rnd() - 0.5) * 8]);
    }
    const input = cases.map(([op, x, y]) => `${op} ${hex(x)}${y !== undefined ? ` ${hex(y)}` : ""}`).join("\n") + "\n";
    const out = execFileSync(exe, { input, encoding: "utf8", maxBuffer: 1 << 24 }).trim().split("\n");
    const fn: Record<string, (x: number, y?: number) => number> = {
      asin: Math.asin, acos: Math.acos, exp: Math.exp, sin: Math.sin, cos: Math.cos, atan: Math.atan,
      atan2: (y, x) => Math.atan2(y, x!), pow: (x, y) => Math.pow(x, y!),
    };
    const wrong = cases.filter(([op, x, y], i) => {
      const js = fn[op]!(x, y);
      return Number.isNaN(js) ? out[i] !== hex(NaN) && !/^7ff8|^fff8/.test(out[i]!) : out[i] !== hex(js);
    });
    expect(wrong.slice(0, 5)).toEqual([]);
  }, 120_000);
});

describe("cpp runtime: rif regular expressions and case mapping are JavaScript's", () => {
  // the models' own patterns first, then the engine's corners: alternation, lazy and
  // bounded repeats, classes, anchors, word boundaries, groups, backreferences, case
  type Case = [op: "test" | "search" | "match" | "split" | "replace" | "upper" | "upcase" | "downcase" | "chars", body: string, flags: string, subject: string, by?: string];
  const cases: Case[] = [
    ["replace", " ", "g", "a b  c", "_"],
    ["replace", "-\\d$", "", "proc-tree-oak-3", ""],
    ["replace", "\\D", "g", "a1b22c333", ""],
    ["replace", "^(proc-vehicle-|veh-)", "", "proc-vehicle-bus-12", ""],
    ["replace", "^(proc-vehicle-|veh-)", "", "veh-cart", "$1|$&|$$"],
    ["replace", "^bld-", "", "bld-house-bld-", ""],
    ["upper", "-([a-z0-9])", "g", "steam-loco-4-car"],
    ["upper", "_([a-z0-9])", "g", "top_speed_x"],
    ["test", "[A-Z]", "", "abcD"],
    ["test", "[A-Z]", "", "abcd"],
    ["test", "[\\s.:/\\[\\]]", "", "a[b"],
    ["test", "[\\s.:/\\[\\]]", "", "ab-c"],
    ["test", "^(left|right)", "", "rightDoor"],
    ["test", "^(time|state|motion|flaps|droop|spin)", "", "droopNose"],
    ["test", "^[a-z0-9-]+$", "", "proc-tree-1"],
    ["test", "^[a-z0-9-]+$", "", "proc_tree"],
    ["test", "^proc-(building|vehicle|tree|woods|prop|preview|char|animal)", "", "proc-woods-x"],
    ["test", "glass", "", "frosted-glass"],
    ["test", "glass|frosted", "i", "FROSTED"],
    ["test", "power-plant|chemical-factory", "", "big-chemical-factory-2"],
    ["match", "(a+?)(b*)", "", "aaabbb"],
    ["match", "a{2,3}", "g", "aaaaaaa"],
    ["match", "(x)?y", "", "y"],
    ["match", "(\\w)\\1", "g", "aabbcd ee"],
    ["match", "\\bfo\\w*", "gi", "Foo food afoot fo"],
    ["match", "[^a-c]+", "g", "abxyzcab12"],
    ["match", "(?:ab)+c", "", "xxababcab"],
    ["match", ".*?(\\d+)$", "", "abc 123"],
    ["match", "z", "", "abc"],
    ["search", "\\d", "", "abc4d"],
    ["search", "q", "", "abc"],
    ["split", "\\s*,\\s*", "", "a , b,c ,d"],
    ["split", "(-)", "", "a-b-c"],
    ["split", "", "", "abc"],
    ["replace", "(\\d+)-(\\d+)", "g", "1-2 and 30-40", "$2:$1"],
    ["replace", "x*", "g", "abc", "-"],
    ["replace", "^|$", "g", "mid", "|"],
    // the lettering's titles: Czech, German, French, Greek and Cyrillic, and the specials
    ["upcase", "", "", "\u010Cesk\u00E9 dr\u00E1hy, \u017Elu\u0165ou\u010Dk\u00FD k\u016F\u0148 \u00FAp\u011Bl \u010F\u00E1belsk\u00E9 \u00F3dy"],
    ["downcase", "", "", "\u010CESK\u00C9 DR\u00C1HY, \u017DLU\u0164OU\u010CK\u00DD K\u016E\u0147 \u00DAP\u011AL \u010E\u00C1BELSK\u00C9 \u00D3DY"],
    ["upcase", "", "", "Stra\u00DFe Soci\u00E9t\u00E9 \u0141\u00F3d\u017A \u00FF \u0149 \u0131 \u017F \u00B5"],
    ["downcase", "", "", "STRASSE SOCI\u00C9T\u00C9 \u0141\u00D3D\u0179 \u0178 \u0130"],
    ["upcase", "", "", "\u03B1\u03B2\u03B3 \u03C2 \u03AC\u03AD\u03AE\u03AF\u03CC\u03CD\u03CE \u0436\u0451\u043B\u0442\u044B\u0439"],
    ["downcase", "", "", "\u0391\u0392\u0393 \u0386\u0388\u0389\u038A\u038C\u038E\u038F \u0416\u0401\u041B\u0422\u042B\u0419 \u0402"],
    // a string's code points (`[...s]`, `for (const ch of s)`), not its bytes
    ["chars", "", "", "\u010Cesk\u00E9 dr\u00E1hy 1-2"],
    ["chars", "", "", "\u20AC\u00B5x\u0149"],
  ];
  it.skipIf(!hasCompiler)("gives the same result as JavaScript for every case", () => {
    const dir = path.join(ROOT, "export", "cpp-runtime-test");
    fs.mkdirSync(dir, { recursive: true });
    const exe = path.join(dir, "strings");
    const runtime = path.join(ROOT, "tools", "cpp-transpile", "runtime");
    execFileSync(process.env.CXX ?? "g++", ["-std=c++20", "-O0", "-ffp-contract=off", "-fno-fast-math", "-Wall", "-Wextra", "-I", runtime,
      "-o", exe, path.join(FIXTURES, "strings_main.cpp"), path.join(runtime, "rif", "runtime.cpp"), path.join(runtime, "rif", "jsmath.cpp")]);
    const input = cases.map((c) => c.filter((x) => x !== undefined).join("\t")).join("\n") + "\n";
    const out = execFileSync(exe, { input, encoding: "utf8" }).split("\n").slice(0, cases.length);
    const list = (a: (string | undefined)[] | null) => (a ? a.map((x) => x ?? "").join("\x1f") : "null");
    cases.forEach(([op, body, flags, s, by], i) => {
      const re = new RegExp(body, flags);
      const js =
        op === "test" ? String(re.test(s))
        : op === "search" ? String(s.search(re))
        : op === "match" ? list(s.match(re))
        : op === "split" ? list(s.split(re))
        : op === "replace" ? s.replace(re, by!)
        : op === "upcase" ? s.toUpperCase()
        : op === "downcase" ? s.toLowerCase()
        : op === "chars" ? list([...s])
        : s.replace(re, (_m: string, g?: string) => (g ?? "").toUpperCase());
      expect(out[i], JSON.stringify(cases[i])).toBe(js);
    });
  }, 120_000);
});
