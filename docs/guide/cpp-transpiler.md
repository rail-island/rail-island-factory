# The C++ transpiler

**Covers** - `pnpm cpp:transpile`: the transpiler that turns the TypeScript a design's builders reach
into native C++ for rail-island-bgfx (no JavaScript engine), the C++ object model it targets (doubles,
the per-build arena, tuples as values), the rules it enforces, the `rif` runtime and the `MeshBuilder`
seam, the design API the game calls, JS-only code, what differs from JavaScript, the bit-exact
comparison with the TypeScript build, timing, and how a new design is taken in.
**Code** - `tools/cpp-transpile/` (`main.ts`, `transpile.ts`, `compare.ts`, `common.ts`,
`runtime/rif/*`, `harness/compare_main.cpp`, `tsconfig.json`), `generator/nativeTarget.ts`,
`test/cppTranspile.test.ts`, `test/cppCompare.test.ts`, `test/fixtures/cpp/`
**See also** - [cs-transpiler.md](cs-transpiler.md), [../models/trees.md](../models/trees.md),
[../models/lod.md](../models/lod.md), [setup-and-build.md](setup-and-build.md), rail-island-bgfx
`docs/tooling/model-import.md`

## What it is

rail-island-bgfx, the native explorer, draws the factory's models compiled into its own binary, for
speed: no embedded JavaScript engine, no baked mesh files. The transpiler reads the factory's TypeScript
with the compiler API and writes C++ that builds the same meshes, bit for bit. It is the C# pilot's
approach ([cs-transpiler.md](cs-transpiler.md)) aimed at C++ and at performance.

It takes in every design of the catalog - buildings, structures, vehicles, props, animals, trees and
the previews, about 1,200 designs from some 690 modules, every level each has. The trees came first;
the rest widened the supported subset of TypeScript as far as they reach.

```bash
pnpm cpp:transpile                          # every design into export/cpp/
pnpm cpp:transpile --trees                  # the tree designs only
pnpm cpp:transpile --ids=proc-tree-oak,...  # chosen designs
pnpm cpp:transpile --out=DIR                # somewhere else (the bgfx import uses a temporary folder)
pnpm cpp:transpile --compare                # and compile, compare with TypeScript and time both
```

It writes only to the gitignored `export/cpp/` (or `--out`); nothing the game or the site imports
changes. The bgfx repository copies the output with its `tools/models/import-models.sh`. A run
rewrites only the files whose content changed and removes parts left over from a larger run, so a
compiler's object files stay valid for the unchanged parts.

## What it writes

| Path | What |
|---|---|
| `models.h` | what every part shares: the structs and classes, the reached modules' declarations as namespaces (`rif::gen::m_trees`), the module constants' `extern`s, the conversions between shapes and the templates |
| `models_NN.cpp` | the function bodies in parts of about 20,000 lines (13 for the whole catalog), so a build compiles them in parallel and no compiler holds the whole; part 00 also defines the module constants and their initialiser |
| `models_api.cpp` | the design table and the design API (`rif::models`) |
| `rif/runtime.h`, `rif/runtime.cpp` | the runtime the generated code is written against |
| `rif/jsmath.h`, `rif/jsmath.cpp` | V8's fdlibm `sin`, `cos`, `tan`, `asin`, `acos`, `atan`, `atan2`, `exp`, `pow`, `hypot`, bit-exact with Node |
| `rif/mesh_builder.h` | the native `MeshBuilder` (the seam) and its `toModel()` |
| `rif/model.h` | the API: `ModelOut`, `Design` (id, title, the game picker's category, parameters, levels), `designs()`, `findDesign(id)`, `build(design, level, params)` |
| `MANIFEST.txt` | the designs and the modules they reached |
| `report.json` | with `--compare`: every comparison and the timing |

The design API takes parameters as string key/value pairs (missing ones take their defaults) and a
level (High = `build`, Low = `buildLod`, Coarse = `buildCoarse`, Max = `buildMax` where a design has one), and returns one
`MeshOut` per material: the material (name, sRGB colour, roughness, metalness, double-sided) and flat
`positions`, `normals` and `colors` (colour multipliers, 1 where the design sets none), the same data the
in-memory GLB holds ([../models/export.md](../models/export.md)).
A tree's `foliage` at High is bare leaf cards: a consumer needs the pictures and texture coordinates of
`tree-cards.js` to draw leaves on them ([../models/leaf-cards.md](../models/leaf-cards.md)), or draws Low.

## How it works

`CppTranspiler` (`transpile.ts`) starts from each design's builder exports and follows every
declaration they reach - functions, constants, classes, types - across modules. It emits each with the
checker's types. Anything outside the supported subset is collected, not thrown at once: a run lists
every unsupported construct with its file, line and column in one `TranspileError`.

### The object model

| TypeScript | C++ |
|---|---|
| `number` | `double`, with JavaScript's `%`, integer wraparound for `| 0` and `>>>`, `Math.round`, `toFixed`, number-to-string |
| `boolean`, `string` | `bool`, `rif::Str` (an arena string view) |
| `T[]` | `rif::Arr<T>*`: header and elements in one arena block, growing in place |
| a fixed-length homogeneous tuple of 1 to 16 (`Vec3`) | `rif::Tup<T, N>`, a value: no allocation, copies on assignment |
| a longer or variadic tuple | `rif::Arr<T>*` |
| an interface, type alias or anonymous object type | a generated struct (named, or `S_<fields>`); shape-to-shape assignment converts |
| an optional field or `T \| undefined` of a value type | `rif::Opt<T>` |
| `Record<string, V>`, `Map`, `Set` | `rif::Rec<V>*`, `rif::Map<K, V>*`, `rif::Set<T>*` (insertion-ordered) |
| a function type, a closure | `rif::Fn<R(A...)>`; closures capture by value, a captured local that is reassigned is boxed |
| a union of two or three members | `rif::Union<A, B>` (three nest: `Union<A, Union<B, C>>`); `==` and truthiness look at the live member |
| a type parameter constrained to string, number or boolean literals | erased to `rif::Str`, `double`, `bool` |
| a class | a struct with `__ctor`; a method is virtual only where a subclass overrides it |
| a generic function | a template, its type arguments inferred at the call |
| a function value passed where a function type with more parameters or other types is expected | an adapter lambda that drops or converts them |
| a regular expression literal | `rif::Regex`: a backtracking matcher for the subset the generator uses (classes, groups, alternation, greedy and lazy repeats, anchors, word boundaries, backreferences, `i` and `g`) |
| `unknown` | `rif::Unit`; `any` is refused |

Every object lives in a **per-build bump arena** (`rif::BuildScope`, thread-local): a build allocates
by moving a pointer and frees everything at once when it returns, so no destructor runs and nothing is
reference-counted. The arena's memory stays with the thread for its next build, as one block of the
size the last one took (up to 64 MiB, `rif::kKeepBuildBytes`; more goes back to the system), so a build
neither asks the system for memory nor faults its pages in again. Module constants are built once, in a
permanent arena (`initModules()`); the module variables builds write are per thread and, but for caches
of plain numbers, reset by every build (below). Builds on different threads do not share state.

Each expression is emitted at the type it is stored as, then coerced to the checker's narrowed type at
the use, then to the target's type. Evaluation order follows JavaScript: an argument whose evaluation
could change an earlier one goes through a temporary.

### Tuples are values

JavaScript tuples are references; `rif::Tup` copies. The two agree unless a tuple is written element by
element after a second name for it exists. `checkTupleWrites` refuses the cases where they could differ.
An element write (`v[0] = ...`) is accepted only:

- into a **fresh local**: a variable initialised from an array literal, a call whose every return is
  fresh, or a fresh conditional, `map`, `slice`, `concat` or `filter`, and never reassigned. Its whole
  value may be used (stored, passed, returned) only after its last element write, and not inside an
  outer loop that writes it again. A write inside a nested closure is refused, except in an array
  method's callback;
- into a **property** whose every read is an element read and every store is fresh.

Anything else is refused with the reason, as is comparing tuples by identity. Rewriting such code to
build a new tuple (`v = [x, v[1], v[2]]`) is always accepted.

A tuple value is never undefined. The factory compiles without `noUncheckedIndexedAccess`, so
`const last = out[out.length - 1]` is typed as the tuple even when `out` is empty, and a guard
`if (last && ...)` would always pass in C++ (an empty tuple of zeros). A tuple tested for truthiness
(`if`, `&&`, `||`, `!`, `?:`) is refused; test the length instead -
`const last = out.length ? out[out.length - 1] : undefined` is a `rif::Opt` of the tuple.

### What differs from JavaScript

- **Identity of converted objects.** A value of one struct passed where another shape is expected is
  converted: a new object with the target's fields (null stays null). A build converts an object to
  the same struct once: a second conversion hands back the first copy (`rif::tlConvMemo`, cleared at
  every build), so one object given twice (`{ front: hood, rear: hood }`, `frCiwl.ts`) is still one
  object and `n === s.rear` tells the ends apart as in JavaScript. An object a call has just made (a
  function whose every return is an object literal) is held by nothing else, so its copy skips the memo
  (`conv_..._fresh`). An interface that `extends`
  another is its own struct too. So a downcast (`c as Variant`, where `c` came in as the base
  `FillCandidate`) finds only the base's fields - refused where the target has a field the value's
  type does not name (`refuseDowncast`) - and a write through the converted copy does not reach
  the original. The generator avoids both: it looks the full object up by a key
  (`previews/blockKit.ts`), or keeps one array of the objects it means (`hullKit.ts` `lodGroups`).
  `this` cast to a structural type (`this as { m: MeshBuilder }`, to write a readonly field) would
  be such a copy, and is refused: write the field itself (`csdCoachParts.ts` `drawingInto`).
  A union of object types (`LodPart | LodRect`) is one merged struct, so a value stored as one is a
  copy too: a Set or Map keyed by such a union is refused (keep one per type, `lodKit.ts` `fitLod`).
  An optional chain (`a?.[0]?.body.kind`) stops at its first nullish link, the links after it
  included. A local read from an array of another element type (`const parts = inside.parts`, typed
  apart from the core's parts) is a converted copy as well, so a mutating call on it (`push`,
  `splice`, `sort`, ...) is refused: type the two alike (`loadPart.ts` `Inside`).
- **Accepted, but wrong in C++.** Three forms pass the transpiler and fail later; write the form in
  brackets. A table read with a key cast to one of its names (`{ ... }[type as "tiled_hall"]`) finds that
  name alone, and calling what it returns crashes (type the table `Record<string, ...>`). Destructuring a
  class's getter (`const { w } = hall`) does not compile (`const w = hall.w`). Nor does a function with a
  default for its last parameter given where a field's function type has fewer (`drawLoneAxle: loneAxle`;
  wrap it: `(m, x, k) => loneAxle(m, x, k)`). `--compare` finds all three (`sets/metroStation.ts`, `hhaDt3.ts`).
- **A union converts arm by arm.** A union passed as another union (a callback returning
  `{ skipTo, party } | boolean` where `{ skipTo, party? } | boolean` is expected, `blockKit.ts`)
  converts the arm it holds, so a `true` stays `true`.
- **A pair of objects keeps the fields of each.** TypeScript types `a ?? b` by the wider of the two
  types, which has fewer fields (`UnitEnd ?? { tip, setback }` is `{ tip, setback }`). A spread of such
  a pair (`{ ...(o.front ?? volumeEnd(...)) }`, `lodUnits.ts` `coachBody`) is copied arm by arm, so
  the given end's windscreens and paint come along as in JavaScript; a pair assigned where its type is
  stated takes that type.
- **Null and undefined are one state.** A `rif::Str`, a pointer or a `rif::Opt` has a single nullish
  value, so code that tells `null` from `undefined` would differ. Two forms are refused: a default
  (`{ top = side } = mats`, `(top: string | null = mat) =>`) for a value whose type includes `null`,
  since JavaScript keeps the null and C++ would take the default (a default of `null` itself is
  accepted); and a strict test (`=== null`, `!== undefined`) of a value that may be either. The
  generator says "none" with `false` instead (`lodKit.ts` `lodBlock`, `worldBusDetail.ts`
  `EndFinish`), or asks a map `has` before `get`.
- **A number or a boolean is never undefined.** TypeScript types a record's value and an array's
  element as present (`EMBED[mat]` is a `number`), so C++ holds it as a plain `double` and a missing
  key would read as NaN. Where such a read is tested - `EMBED[mat] ?? 0`, `t[k] === undefined` - it is
  made a nullable read (`rif::get`, `rif::atOpt`), which tells absent from present. Any other null
  test of a value C++ holds as a plain number or boolean is refused, since it would be constant: the
  value's type hid a null (`bounds[i]!` of a `(number | null)[]`, `lodKit.ts` `cells`; a `?? null`
  whose result is typed `number`). Keep the null in the type, or test the length or the key first.
  An array pattern's element whose type takes undefined, or that has a default (`[d0, d1, side]`
  over 2- and 3-tuples, `shinkansen.ts` cab windows), is read the same way, so it is undefined past
  the end. Two optional values compare with their presence (`rif::optEq`): an absent door is not
  door 0 (`busBody.ts`). An array element under `===` or `!==` is read with its presence too, so one
  past the end equals nothing (`trucks[i] !== false` holds for a third bogie, `shinkansen.ts` `carLod`).
- **Map and Set keys.** A `-0` key is stored as `+0`, as JavaScript's SameValueZero does.
- **A literal that spreads a record** (`{ ...TOWER_PALETTE, plaster }`) is a `rif::Rec`, though
  TypeScript types it by its named members alone.
- **A spread copies the fields an object has.** `{ livery, cab, ...o }` with `o: Partial<TruckSpec>`
  copies only o's present fields: a null pointer, an undefined string, an empty `rif::Opt` or an empty
  union is taken as absent, so a field set explicitly to `undefined` does not clear the literal's value
  as it would in JavaScript. A later property does (`{ ...s, setback: undefined }`); a key set to
  `undefined` in a literal with nothing spread before it - an override meant to clear the key where the
  object is spread (`leadEnd: { lowWell: undefined }`) - is refused. Say none with `false` there
  (`nlDdz.ts`, `ShinkansenSeries.lowWell`), or set the key after the spread (`cd169.ts`).
- **Strings are UTF-8 bytes.** `length`, indexing and `charCodeAt` count bytes, which is JavaScript's
  count for the ASCII the generator indexes; `[...s]` splits whole code points. `toUpperCase` and
  `toLowerCase` map Latin-1, Latin Extended-A, Greek and Cyrillic as JavaScript does (`ß` to `SS`), so
  the lettering's accented titles (`Ceske drahy` with its hacek and acutes) find their glyphs. Strings
  order by bytes, which is JavaScript's UTF-16 order below U+E000.
- **Module state a build writes.** A module variable that a function reassigns (`let style`), or a
  container it mutates (a memo `Map`, a `WeakMap` keyed by a builder or an array, `CACHE.get(k)!.push`),
  is per thread in C++ and reset to its initial value at the start of every build
  (`rif::gen::resetBuildState`, called by `rif::models::build`). JavaScript keeps such state from one
  build to the next; here the previous build's objects are freed with its arena and another thread may
  be building, so a cache starts empty and a `WeakMap` never meets a dead key's address. A design's
  model must not depend on what an earlier build left behind - in TypeScript neither.
  One kind is kept from build to build on its thread, as in JavaScript: a `const X = new Map()` from
  numbers to numbers, booleans, tuples of numbers or one more such map (`DEPTH`, a nose's depths by row,
  `cnCrh380am.ts`). It holds nothing of a build's arena and lives in one of its own
  (`rif::keptArena`, `rif::keptOr`), which grows with the different points asked for and is freed with the
  thread. A nested map has to be made in the call that stores it (`X.set(y, (row = new Map()))`), and `X`
  used only through `get`, `set` and `has`; otherwise the cache is reset like the rest. A container
  made at load time and reached only through a closure (`const planters = new Map()` inside the
  function that makes each woods type) is not a module variable, so it is not reset: the runtime
  freezes every container module initialization made, and a build that writes one (`set`, `delete`,
  `clear`, growing an array) throws `std::logic_error`. Keep such a cache in a module variable
  (`woods.ts` `PLANTERS`).
- **Tuples are values** (above): element writes are checked; comparing tuples compares elements.

### JS-only code

A few devices exist for Node alone: a memo cache keyed by object identity, a recorder that replays
calls, a patch on a prototype. They sit behind `NATIVE` (`generator/nativeTarget.ts`, `false` in
TypeScript): the transpiler keeps only the live branch of `if (NATIVE)` / `if (!NATIVE)` and of
`NATIVE ? a : b`, takes nothing only the other branch reaches, and treats `NATIVE` as `true`, so the
C++ follows the plain path. Both branches must give the same model; the comparison checks it.

### The seam

`generator/meshBuilder.ts` and `threeBuilder.ts` are not transpiled. `MeshCore` (`generator/meshCore.ts`)
is, and the native `rif::MeshBuilder` derives from it, so a design calls the same members it calls in
TypeScript. `toModel()` reads the groups and palette into a `ModelOut`. A generator class that extends
`MeshBuilder` is emitted after the seam's header and constructed through `MeshCore`'s constructor.

### Bit-exactness

The C++ is compiled without contraction or fast-math (`-ffp-contract=off -fno-fast-math`, MSVC
`/fp:precise`); doubles everywhere; `Math` functions with no exact IEEE result go through the fdlibm
port V8 uses (`jsmath`: `sin`, `cos`, `tan`, `asin`, `acos`, `atan`, `atan2`, `exp`, `hypot`; the C
library's differ in the last bit). `Math.pow` is fdlibm too; a squared value is `x * x` exactly as V8 does it, and
a small per-thread memo serves repeats. The result is the same mesh as the TypeScript build to the last
bit of every `Float32` the GLB would hold.

Strings convert to numbers (`Number(s)`, `+s`, `rif::toNumber`) through `std::strtod`, which is
correctly rounded, behind a filter that admits only JavaScript's decimal syntax and one leading sign.
A partial parse is NaN; overflow gives +-Infinity and underflow 0 or a denormal, as in JavaScript.
`strtod` reads the locale's decimal point: the runtime never calls `setlocale`, so the "C" locale
applies, and a consumer that sets another numeric locale would break it.

### Platforms

The runtime is plain C++20 with the standard library. It avoids floating-point `std::from_chars`,
which Apple's libc++ ships only from macOS 26; it uses floating-point `std::to_chars` (shortest
round-trip digits for number-to-string), which Apple ships from macOS 13.3. The harness compiles with
g++ on Linux; the output also has to pass Clang (macOS, the game's iOS build), which is stricter:
check it with `clang++ -std=c++20 -fsyntax-only -I <out> <out>/models_*.cpp`.

An expression statement whose value is all it has - a bare name, a member, a cast, `void x;`,
`undefined` - is written `(void)(...)` (`(void)0` for `undefined`). Its C++ may begin with a type and
a `(`, and `rif::Fn<T>(&m_mod::name);` is the declaration of a reference (the most vexing parse): g++
let it through, Clang refuses it. Calls, `new`, assignments, increments, `delete` and the comma and
logical operators stay plain statements.

## Comparing and timing

`--compare` (`compare.ts`) compiles the parts, the API and the runtime with `harness/compare_main.cpp`
(`g++` or `$CXX`, `-O2` with the flags above), each source to its own object in parallel (`CPP_JOBS`,
default the CPU count; an object newer than its source and the headers is kept), then builds every
design at every coverage combination of its parameters ([../models/lod.md](../models/lod.md)) at every
level it has, in both languages. `CPP_COMBOS=n` takes the defaults and n - 1 other combinations spread
through the list instead: the whole catalog's coverage is about 97,000 builds. A build that throws in
one language must throw in the other. It compares the
`Float32` bits of positions, normals and colours per material, with the materials in order by name. The run
fails on any difference. `CPP_ROUNDS` (default 5; 0 skips timing) sets the timed rounds.

The whole catalog: 1,205 designs from 688 modules, 5,088 builds at three combinations each
(`CPP_COMBOS=3`), all identical (2026-12-23; about 11 minutes on four cores, half of it compiling).

Timing over a sample of 125 designs from every category at their defaults and every level (256 builds,
897,000 triangles, one thread): 1.8 s in C++; under Node, with the lean builder the game bundles, 8.7 s
for the first build of each and 3.8 s once warm. `--compare`'s own timing uses the recording builder and a
warm process.

At phase one: 13 tree designs, 580 builds, all identical. The transpiled code builds them about four
times as fast as TypeScript under Node (5.6 s against 21.7 s over three rounds on the cloud container;
a single tree builds in about 1 ms). About a third of the C++ time is `pow` in the per-vertex sRGB
conversion, kept for exactness.

### What costs time

Measured over a sample of 125 designs from every category at their defaults (256 builds, one thread),
2026-12-23:

- **A conversion in a hot loop.** The memo above costs more than the copy. The cab nose's scan converts a
  query for every point (300,000 in one TGV M), each new, so without the memo (`makesObject`); an object
  kept in a variable first goes through it: state the type the callee takes.
- **A short array where a tuple would do.** An array lives in the arena, a tuple on the stack. A const
  local of up to four numbers that is only read by literal index (`const u = [x, y, z]`, `MeshCore.tri`)
  is made a tuple (`stackArray`); one passed on or written needs its type stated (`const u: Vec3 = ...`).
- **A cache reset by every build** where JavaScript keeps it: keep to the form above.
- **Compiler settings do not matter**: `-O3 -march=x86-64-v3`, link-time and profile-guided optimisation
  and Clang were all within the measurement's noise of `g++ -O2`.

Compare like with like: a warm Node process keeps its caches (`buildCaches.ts` too) and its compiled
code, so repeated builds of one design flatter it, and the first build of each design is about three
times slower.

## Tests

- `test/cppTranspile.test.ts` (quick suite): the tuple fixtures (`test/fixtures/cpp/tuples.ts`) - the
  accepted ones transpile, the refused ones fail with their reasons - the module rules
  (`test/fixtures/cpp/modules.ts`: module state a build writes is per thread and reset per build,
  read-only tables are shared, a record spread stays a record, an absent array converts to null, an
  optional chain stops at its first nullish link, a module's top-level statements run in its init,
  a bare value used as a statement is discarded through `(void)`, only the live branch of a
  `NATIVE ? a : b` is taken,
  and the refusals: a `this` cast to a structural type, a Set or Map keyed by a union of object
  types, an identity taken from a merged union, a tuple tested for truthiness, a write into a
  converted array, a default for a value that may be null, a strict test of a value that may be null
  or undefined, a null test of a value typed never null; and the rules: a record's key or an array's
  index tested for absence is read as possibly absent, as is an array pattern's element past a shorter
  tuple's end, two optional numbers compare with their presence, as does an array element under `!==`,
  one object converts once a build, a union converts arm by arm, a spread of `a ?? b` copies each arm's
  fields, a spread skips an empty union, and a key set to undefined with nothing spread before it is
  refused), every tree design transpiles
  at every level, `rif::toNumber` gives the same double as `Number()` for a set of edge cases
  (`test/fixtures/cpp/toNumber_main.cpp`), and the regular expressions and case mapping give
  JavaScript's results on the generator's own patterns and the engine's corners
  (`test/fixtures/cpp/strings_main.cpp`), and a container made at load time throws when a build
  writes it and a `-0` key is `+0` (`test/fixtures/cpp/frozen_main.cpp`), and `rif::jsmath` gives
  Node's `Math` results bit for bit on random and edge inputs (`test/fixtures/cpp/jsmath_main.cpp`);
  the compiled ones are skipped where no C++ compiler is installed.
- `test/cppCompare.test.ts` (full suite only): the `--compare` run over the tree designs, and over
  the designs that once built differently in C++ (`REGRESSIONS`, three combinations each), skipped
  where no C++ compiler is installed.

`pnpm exec tsc --noEmit -p tools/cpp-transpile/tsconfig.json` type-checks the tool.

## A new design

Every design is taken in, so a new one is transpiled with the rest:

1. Run `pnpm cpp:transpile --ids=<id>`. Each unsupported construct is listed with its location.
   Support it in `transpile.ts` (and the runtime) when it is general; rewrite the design's code when a
   cheaper equivalent exists (a tuple built whole instead of written element by element, a lookup by
   key instead of a downcast), keeping the TypeScript's model as it was.
2. Run `pnpm cpp:transpile --ids=<id> --compare` until every build is identical.
3. Re-import in rail-island-bgfx when the game should have it.

Generated C++ is never edited by hand; neither is the copy in the bgfx repository.
