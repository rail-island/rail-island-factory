// The TypeScript-to-C++ transpiler (docs/guide/cpp-transpiler.md): the code a
// design's build functions reach, typed by the TypeScript checker, written as
// statically typed C++ on the runtime in runtime/rif/.
//
// - Reach is per declaration: a top-level statement, or one member of a class,
//   pulled in by an identifier the reached code names. Nothing else of a module is
//   looked at. Symbols of meshBuilder.ts are the seam: the C++ MeshBuilder is
//   runtime/rif/mesh_builder.h over the transpiled MeshCore.
// - Types: number is double, boolean bool, string rif::Str, arrays and tuples
//   rif::Arr<T>*, Record and Map rif::Rec / rif::Map, Set rif::Set, function types
//   rif::Fn<R(A...)>, classes C*, every other object type a struct S* - one struct per
//   distinct field list, named after the type alias or interface that has it. An
//   optional number or boolean is rif::Opt<T>; a pointer, string or function is its
//   own nullable form.
// - Every expression is written with its storage type and converted to the type the
//   checker narrows it to, then to the type its context wants (`coerce`).
// - Evaluation order is JavaScript's: where C++ leaves an order unspecified (the
//   arguments of a call, the operands of a binary operator) and two of them have
//   effects, they are taken into temporaries in order first.
// - A local captured by a closure and assigned after its declaration lives in the
//   arena (rif::box), so every closure and the function see one variable.
// - Unsupported constructs are errors naming file, line and kind, all reported at once.

import ts from "typescript";
import path from "node:path";
import crypto from "node:crypto";

export class TranspileError extends Error {}

export interface Entry {
  source: string;
  names: string[];
}

export interface MemberEntry {
  source: string;
  cls: string;
  names: string[];
}

interface Out {
  code: string;
  cpp: string;
  /** A local C++ lambda (`auto f = [=](...)`): its type is the closure, convertible to `cpp`. */
  lambda?: boolean;
}

interface Field {
  name: string;
  cname: string;
  cpp: string;
}

interface Shape {
  id: number;
  fields: Field[];
  names: Set<string>;
  key: string;
  canonical: number;
  hint: string;
  /** Merged from a union of object types: each value stored as one is a copy. */
  merged?: boolean;
}

export interface TranspileResult {
  /** The declarations every part includes (models.h): types, prototypes, module variables, conversions, templates. */
  header: string;
  /** The definitions, split into translation units of about PART_LINES lines; the first also defines the module variables and initModules. */
  parts: string[];
  modules: string[];
  stats: Record<string, number>;
  /** C++ name of an entry function, by `source:name`. */
  entryNames: Map<string, string>;
}

const CPP_KEYWORDS = new Set(
  `alignas alignof and and_eq asm auto bitand bitor bool break case catch char char8_t char16_t char32_t class compl concept const consteval constexpr constinit const_cast continue co_await co_return co_yield decltype default delete do double dynamic_cast else enum explicit export extern false float for friend goto if inline int long mutable namespace new noexcept not not_eq nullptr operator or or_eq private protected public register reinterpret_cast requires return short signed sizeof static static_assert static_cast struct switch template this thread_local throw true try typedef typeid typename union unsigned using virtual void volatile wchar_t while xor xor_eq near far small interface NAN INFINITY EOF NULL errno assert min max rif std m T`.split(" "),
);

const MATH_FN: Record<string, string> = {
  sin: "rif::jsmath::sin", cos: "rif::jsmath::cos", tan: "rif::jsmath::tan", atan: "rif::jsmath::atan", atan2: "rif::jsmath::atan2",
  pow: "rif::powJs", sqrt: "std::sqrt", abs: "std::fabs", floor: "std::floor", ceil: "std::ceil", trunc: "std::trunc",
  round: "rif::jsRound", sign: "rif::jsSign", imul: "rif::imul", exp: "rif::jsmath::exp", log: "std::log", log2: "std::log2", log10: "std::log10",
  asin: "rif::jsmath::asin", acos: "rif::jsmath::acos", cbrt: "std::cbrt", fround: "rif::fround",
};
const MATH_CONST: Record<string, string> = {
  PI: "3.141592653589793", E: "2.718281828459045", SQRT2: "1.4142135623730951", SQRT1_2: "0.7071067811865476",
  LN2: "0.6931471805599453", LN10: "2.302585092994046", LOG2E: "1.4426950408889634", LOG10E: "0.4342944819032518",
};
const PURE_GLOBALS = new Set(["Math", "Number", "isFinite", "isNaN", "parseInt", "parseFloat", "String"]);

/** The array methods that change the array they are called on. */
const ARRAY_MUTATORS = new Set(["push", "pop", "shift", "unshift", "splice", "sort", "reverse", "fill", "copyWithin"]);
const UNDEF = "@undefined";

export class CppTranspiler {
  readonly program: ts.Program;
  readonly checker: ts.TypeChecker;
  private readonly genDir: string;
  private readonly seamFiles: Set<string>;
  private errors: string[] = [];

  // reach
  private queue: ts.Node[] = [];
  private seen = new Set<ts.Node>();
  private reachedTop = new Set<ts.Statement>();
  /** The modules some statement of which is reached: their top-level statements run when they load. */
  private reachedFiles = new Set<ts.SourceFile>();
  /** The element or property read whose nullishness is being tested (presenceRead). */
  private presenceNode: ts.Node | undefined;
  private reachedMembers = new Set<ts.Node>();
  private reachedClasses = new Set<ts.ClassDeclaration>();

  // shapes
  private shapes: Shape[] = [];
  private shapeOfType = new Map<ts.Type, number>();
  private shapeNames = new Map<number, string>();
  private conversions = new Map<string, { from: number; to: number; name: string; fresh?: boolean }>();
  private convCtx = "";

  private shapeWhere(sh: Shape): string {
    return `${sh.hint || "struct"}{${sh.fields.map((f) => f.name).slice(0, 6).join(",")}}`;
  }

  // per-function state
  private boxed = new Set<ts.Symbol>();
  private lambdaLocals = new Set<ts.Symbol>();
  private retStack: string[] = [];
  private classStack: ts.ClassDeclaration[] = [];
  private lambdaDepth = 0;
  private tmpCount = 0;
  private localNames = new Map<ts.Symbol, string>();
  private pureFns = new Map<ts.Node, boolean>();
  private stats = { functions: 0, classes: 0, structs: 0, conversions: 0, lines: 0, parts: 0 };

  constructor(generatorDir: string, tsconfig: string) {
    this.genDir = path.resolve(generatorDir);
    const cfg = ts.readConfigFile(tsconfig, ts.sys.readFile);
    const parsed = ts.parseJsonConfigFileContent(cfg.config, ts.sys, path.dirname(tsconfig));
    const files = parsed.fileNames.filter((f) => path.resolve(f).startsWith(this.genDir + path.sep));
    this.program = ts.createProgram(files, { ...parsed.options, noEmit: true });
    this.checker = this.program.getTypeChecker();
    this.seamFiles = new Set(["meshBuilder.ts", "threeBuilder.ts"].map((f) => path.join(this.genDir, f)));
  }

  // ---------------------------------------------------------------------------
  // Diagnostics

  private where(node: ts.Node): string {
    const sf = node.getSourceFile();
    const { line, character } = sf.getLineAndCharacterOfPosition(node.getStart());
    return `${path.relative(this.genDir, sf.fileName)}:${line + 1}:${character + 1}`;
  }

  private fail(node: ts.Node, what: string): Out {
    this.errors.push(`${this.where(node)}: ${what}: ${node.getText().slice(0, 120).replace(/\s+/g, " ")}`);
    return { code: "/*unsupported*/0", cpp: "double" };
  }

  // ---------------------------------------------------------------------------
  // Reach

  private sourceFile(rel: string): ts.SourceFile {
    const sf = this.program.getSourceFile(path.join(this.genDir, rel));
    if (!sf) throw new TranspileError(`no source ${rel}`);
    return sf;
  }

  private inGenerator(node: ts.Node): boolean {
    const f = path.resolve(node.getSourceFile().fileName);
    return f.startsWith(this.genDir + path.sep) && !this.seamFiles.has(f);
  }

  private isSeam(node: ts.Node): boolean {
    return this.seamFiles.has(path.resolve(node.getSourceFile().fileName));
  }

  private resolve(sym: ts.Symbol | undefined): ts.Symbol | undefined {
    if (sym && sym.flags & ts.SymbolFlags.Alias) return this.checker.getAliasedSymbol(sym);
    return sym;
  }

  /** The unit a declaration belongs to when it is a top-level declaration or a class member, else null. */
  private unitOf(decl: ts.Node): ts.Node | null {
    if (!this.inGenerator(decl)) return null;
    if (ts.isFunctionDeclaration(decl) && ts.isSourceFile(decl.parent)) return decl;
    if (ts.isClassDeclaration(decl) && ts.isSourceFile(decl.parent)) return decl;
    // a name a module-level destructuring binds (`const { W, A } = RAILJET;`): its statement
    if (ts.isBindingElement(decl)) {
      let d: ts.Node = decl;
      while (ts.isBindingElement(d) || ts.isObjectBindingPattern(d) || ts.isArrayBindingPattern(d)) d = d.parent;
      return ts.isVariableDeclaration(d) ? this.unitOf(d) : null;
    }
    if (ts.isVariableDeclaration(decl) && ts.isVariableDeclarationList(decl.parent) && ts.isVariableStatement(decl.parent.parent) && ts.isSourceFile(decl.parent.parent.parent)) return decl.parent.parent;
    if ((ts.isMethodDeclaration(decl) || ts.isPropertyDeclaration(decl) || ts.isGetAccessor(decl) || ts.isSetAccessor(decl) || ts.isConstructorDeclaration(decl)) && ts.isClassDeclaration(decl.parent)) return decl;
    if (ts.isParameter(decl) && ts.isConstructorDeclaration(decl.parent) && ts.getModifiers(decl)?.length) return decl;
    return null;
  }

  private enqueue(n: ts.Node): void {
    if (this.seen.has(n)) return;
    this.seen.add(n);
    this.queue.push(n);
  }

  private reachIdentifier(id: ts.Identifier): void {
    // `{ hw, endPlan }` reaches the values its shorthand properties name
    const short = ts.isShorthandPropertyAssignment(id.parent) && id.parent.name === id;
    const sym = this.resolve(short ? this.checker.getShorthandAssignmentValueSymbol(id.parent) : this.checker.getSymbolAtLocation(id));
    for (const d of sym?.declarations ?? []) {
      const u = this.unitOf(d);
      if (u) this.enqueue(u);
      // a member of the seam's MeshBuilder is the transpiled MeshCore's member of that name
      if (this.isSeam(d) && ts.isClassDeclaration(d.parent)) {
        const name = this.memberName(d);
        for (let b = this.baseOf(d.parent); b && name; b = this.baseOf(b)) {
          if (!this.inGenerator(b)) continue;
          for (const m of b.members) if (this.memberName(m) === name) this.enqueue(m);
          for (const c of b.members.filter(ts.isConstructorDeclaration)) for (const p of c.parameters) if (this.memberName(p) === name && ts.getModifiers(p)?.length) this.enqueue(p);
        }
      }
      if (this.isSeam(d) && ts.isClassDeclaration(d)) {
        for (let b = this.baseOf(d); b; b = this.baseOf(b)) if (this.inGenerator(b)) this.enqueue(b);
      }
    }
  }

  private walkReach(node: ts.Node): void {
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node) || ts.isInterfaceDeclaration(node) || ts.isTypeAliasDeclaration(node)) return;
    if (ts.isTypeNode(node) && !ts.isExpressionWithTypeArguments(node)) return;
    if (ts.isIdentifier(node)) {
      this.reachIdentifier(node);
      return;
    }
    this.eachLive(node, (c) => this.walkReach(c));
  }

  /**
   * The branch of `if (NATIVE)` / `if (!NATIVE)` and of `NATIVE ? a : b` the C++ keeps
   * (generator/nativeTarget.ts): true the first, false the second, null for any other node.
   */
  nativeIf(n: ts.Node): boolean | null {
    if (!ts.isIfStatement(n) && !ts.isConditionalExpression(n)) return null;
    let c = ts.isIfStatement(n) ? n.expression : n.condition;
    let neg = false;
    while (ts.isParenthesizedExpression(c)) c = c.expression;
    if (ts.isPrefixUnaryExpression(c) && c.operator === ts.SyntaxKind.ExclamationToken) {
      neg = true;
      c = c.operand;
    }
    if (!ts.isIdentifier(c) || c.text !== "NATIVE") return null;
    const d = this.resolve(this.checker.getSymbolAtLocation(c))?.declarations?.[0];
    if (!d || !d.getSourceFile().fileName.endsWith("/nativeTarget.ts")) return null;
    return !neg;
  }

  /** ts.forEachChild without the branch of an `if (NATIVE)` or a `NATIVE ? a : b` the C++ drops. */
  eachLive(n: ts.Node, f: (c: ts.Node) => void): void {
    const keep = this.nativeIf(n);
    if (keep === null) {
      ts.forEachChild(n, f);
      return;
    }
    const s = n as ts.IfStatement | ts.ConditionalExpression;
    const live = ts.isIfStatement(s) ? (keep ? s.thenStatement : s.elseStatement) : keep ? s.whenTrue : s.whenFalse;
    if (live) f(live);
  }

  /**
   * A module loads whole: its top-level statements that are no declaration
   * (`PARAMS["proc-vehicle-rocket"] = [...]`, a loop filling a table) run then, so they
   * are reached with it, and init() runs them in order among the variables.
   */
  private reachModule(sf: ts.SourceFile): void {
    if (this.reachedFiles.has(sf)) return;
    this.reachedFiles.add(sf);
    for (const st of sf.statements) {
      if (!(ts.isVariableStatement(st) || ts.isFunctionDeclaration(st) || ts.isClassDeclaration(st) || ts.isInterfaceDeclaration(st) || ts.isTypeAliasDeclaration(st) || ts.isImportDeclaration(st) || ts.isExportDeclaration(st) || ts.isEnumDeclaration(st) || ts.isModuleDeclaration(st) || ts.isEmptyStatement(st))) {
        this.reachedTop.add(st);
        this.walkReach(st);
      }
    }
  }

  private classOf(n: ts.Node): ts.ClassDeclaration {
    return (ts.isParameter(n) ? n.parent.parent : n.parent) as ts.ClassDeclaration;
  }

  private process(n: ts.Node): void {
    if (ts.isClassDeclaration(n)) {
      this.reachedClasses.add(n);
      for (const h of n.heritageClauses ?? []) for (const t of h.types) this.walkReach(t.expression);
      const ctor = n.members.find(ts.isConstructorDeclaration);
      if (ctor) this.enqueue(ctor);
      return;
    }
    if (ts.isVariableStatement(n) || ts.isFunctionDeclaration(n)) {
      this.reachedTop.add(n);
      this.walkReach(n);
      this.reachModule(n.getSourceFile());
      return;
    }
    // a class member
    const cls = this.classOf(n);
    this.enqueue(cls);
    this.reachedMembers.add(n);
    if (ts.isConstructorDeclaration(n)) {
      for (const p of n.parameters) if (ts.getModifiers(p)?.length) this.enqueue(p);
    }
    this.walkReach(n);
  }

  private baseOf(c: ts.ClassDeclaration): ts.ClassDeclaration | null {
    const ext = c.heritageClauses?.find((h) => h.token === ts.SyntaxKind.ExtendsKeyword)?.types[0];
    if (!ext) return null;
    const sym = this.resolve(this.checker.getSymbolAtLocation(ext.expression));
    const d = sym?.declarations?.find(ts.isClassDeclaration);
    return d ?? null;
  }

  private memberName(m: ts.Node): string | null {
    const n = (m as ts.ClassElement).name ?? (ts.isParameter(m) ? m.name : undefined);
    return n && (ts.isIdentifier(n) || ts.isStringLiteral(n)) ? n.text : null;
  }

  private drain(): void {
    for (;;) {
      while (this.queue.length) this.process(this.queue.shift()!);
      // an override of a reached member in a reached subclass is reached too
      let more = false;
      for (const d of this.reachedClasses) {
        for (let b = this.baseOf(d); b; b = this.baseOf(b)) {
          for (const m of d.members) {
            const name = this.memberName(m);
            if (!name || this.seen.has(m) || ts.isConstructorDeclaration(m)) continue;
            if (b.members.some((bm) => this.memberName(bm) === name && this.reachedMembers.has(bm))) {
              this.enqueue(m);
              more = true;
            }
          }
        }
      }
      if (!more) return;
    }
  }

  /** About how many lines of definitions go in one part (translation unit) of the output. */
  static readonly PART_LINES = 20000;

  /** Entry `source:name` -> its declaration's `source:name`, where it was re-exported. */
  private readonly entryAliases = new Map<string, string>();

  reach(entries: Entry[], members: MemberEntry[] = []): void {
    for (const e of entries) {
      const sf = this.sourceFile(e.source);
      const modSym = this.checker.getSymbolAtLocation(sf);
      for (const name of e.names) {
        const sym = this.resolve(modSym && this.checker.getExportsOfModule(modSym).find((s) => s.name === name));
        const d = sym?.declarations?.[0];
        const u = d && this.unitOf(d);
        if (!u) throw new TranspileError(`no top-level export ${name} in ${e.source}`);
        const own = d && (d as ts.NamedDeclaration).name;
        if (own && ts.isIdentifier(own)) this.entryAliases.set(`${e.source}:${name}`, `${path.relative(this.genDir, d.getSourceFile().fileName)}:${own.text}`);
        this.enqueue(u);
      }
    }
    for (const m of members) {
      const sf = this.sourceFile(m.source);
      const cls = sf.statements.find((s): s is ts.ClassDeclaration => ts.isClassDeclaration(s) && s.name?.text === m.cls);
      if (!cls) throw new TranspileError(`no class ${m.cls} in ${m.source}`);
      this.enqueue(cls);
      for (const name of m.names) {
        const found = name === "constructor" ? cls.members.filter(ts.isConstructorDeclaration) : cls.members.filter((x) => this.memberName(x) === name);
        const params = cls.members.filter(ts.isConstructorDeclaration).flatMap((c) => c.parameters.filter((p) => this.memberName(p) === name && ts.getModifiers(p)?.length));
        if (!found.length && !params.length) throw new TranspileError(`no member ${name} in ${m.cls}`);
        for (const f of [...found, ...params]) this.enqueue(f);
      }
    }
    this.drain();
  }

  // ---------------------------------------------------------------------------
  // Names

  static escape(name: string): string {
    return CPP_KEYWORDS.has(name) ? `${name}_` : name.replace(/\$/g, "_S");
  }

  private moduleNs(file: string): string {
    return `m_${path.relative(this.genDir, file).replace(/\.ts$/, "").replace(/[^A-Za-z0-9]/g, "_")}`;
  }

  private anonClasses = new Map<ts.Node, string>();
  private readonly classNames = new Map<ts.ClassLikeDeclaration, string>();

  private className(c: ts.ClassLikeDeclaration): string {
    if (c.name) {
      // two modules may each have a class of the same name (ships.ts and hullKit.ts TriBatch)
      let n = this.classNames.get(c);
      if (!n) {
        const taken = new Set(this.classNames.values());
        const base = CppTranspiler.escape(c.name.text);
        n = base;
        for (let i = 2; taken.has(n); i++) n = `${base}_${i}`;
        this.classNames.set(c, n);
      }
      return n;
    }
    let n = this.anonClasses.get(c);
    if (!n) {
      n = `AnonClass${this.anonClasses.size + 1}`;
      this.anonClasses.set(c, n);
      this.fail(c, "an unnamed class");
    }
    return n;
  }

  private tmp(prefix = "t"): string {
    return `_${prefix}${++this.tmpCount}`;
  }

  private localName(sym: ts.Symbol): string {
    return this.localNames.get(sym) ?? CppTranspiler.escape(sym.name);
  }

  // ---------------------------------------------------------------------------
  // Types

  private isUndefinedLike(t: ts.Type): boolean {
    return !!(t.flags & (ts.TypeFlags.Undefined | ts.TypeFlags.Null | ts.TypeFlags.Void));
  }

  private nullable(cpp: string): string {
    if (cpp === "double" || cpp === "bool" || this.tup(cpp) || this.htup(cpp)) return `rif::Opt<${cpp}>`;
    return cpp;
  }

  private nonNull(cpp: string): string {
    const m = cpp.match(/^rif::Opt<(.+)>$/);
    return m ? m[1]! : cpp;
  }

  /** A mixed tuple's element types, or null. */
  private htup(cpp: string): string[] | null {
    const m = cpp.match(/^rif::HTup<(.+)>$/);
    return m ? this.splitTop(m[1]!) : null;
  }

  /** A two-member union's members, split at the top-level comma. */
  private unionParts(cpp: string): [string, string] | null {
    const m = cpp.match(/^rif::Union<(.+)>$/);
    if (!m) return null;
    const p = this.splitTop(m[1]!);
    return p.length === 2 ? [p[0]!, p[1]!] : null;
  }

  /** A value tuple's element type and length, or null. */
  private tup(cpp: string): { el: string; n: number } | null {
    const m = cpp.match(/^rif::Tup<(.+), (\d+)>$/);
    return m ? { el: m[1]!, n: Number(m[2]) } : null;
  }

  private typeArgs(t: ts.Type): readonly ts.Type[] {
    return this.checker.getTypeArguments(t as ts.TypeReference);
  }

  /** An object type that is a struct: not an array, tuple, function, class instance or library type. */
  private isPlainObject(t: ts.Type): boolean {
    if (t.isIntersection()) return t.types.every((x) => this.isPlainObject(x));
    if (!(t.flags & ts.TypeFlags.Object)) return false;
    if (this.checker.isArrayType(t) || this.checker.isTupleType(t) || this.isFunctionType(t)) return false;
    const sym = t.getSymbol();
    if (sym?.declarations?.some(ts.isClassDeclaration)) return false;
    const lib = this.libName(t);
    if (lib && lib !== "__object" && lib !== "__type") return false;
    if (this.checker.getIndexInfoOfType(t, ts.IndexKind.String)) return false;
    return true;
  }

  private isFunctionType(t: ts.Type): boolean {
    return t.getCallSignatures().length > 0 && t.getProperties().length === 0;
  }

  private libName(t: ts.Type): string | null {
    const sym = t.getSymbol() ?? t.aliasSymbol;
    const d = sym?.declarations?.[0];
    if (!d) return null;
    return d.getSourceFile().hasNoDefaultLib || /lib\..*\.d\.ts$/.test(d.getSourceFile().fileName) ? sym!.name : null;
  }

  /** The C++ type of a TypeScript type, as a value is stored. */
  cpp(t: ts.Type, node?: ts.Node): string {
    if (t.flags & ts.TypeFlags.TypeParameter) {
      const c = this.checker.getBaseConstraintOfType(t);
      if ((t as ts.TypeParameter & { isThisType?: boolean }).isThisType) return this.cpp(c ?? t, node);
      return this.erasedParam(t) ?? `T_${t.symbol.name}`;
    }
    if (t.flags & (ts.TypeFlags.Number | ts.TypeFlags.NumberLiteral)) return "double";
    if (t.flags & (ts.TypeFlags.Boolean | ts.TypeFlags.BooleanLiteral)) return "bool";
    if (t.flags & (ts.TypeFlags.String | ts.TypeFlags.StringLiteral | ts.TypeFlags.TemplateLiteral)) return "rif::Str";
    if (t.flags & ts.TypeFlags.Void) return "void";
    if (t.flags & (ts.TypeFlags.Undefined | ts.TypeFlags.Null)) return UNDEF;
    if (t.flags & ts.TypeFlags.Never) return "void";
    if (t.isUnion()) {
      const rest = t.types.filter((x) => !this.isUndefinedLike(x));
      const opt = rest.length < t.types.length;
      if (!rest.length) return UNDEF;
      // plain object members (and intersections of them) merge into one struct
      const objs = rest.filter((x) => this.isPlainObject(x));
      const others = rest.filter((x) => !objs.includes(x));
      const merged = objs.length >= 2 ? this.shapeCpp(objs.length === rest.length ? t : (this.checker as unknown as { getUnionType(types: ts.Type[]): ts.Type }).getUnionType(objs), node, objs) : null;
      let parts = [...new Set([...(merged ? [merged] : objs.map((x) => this.cpp(x, node))), ...others.map((x) => this.cpp(x, node))])];
      // arrays and tuples of one element type: one array
      if (parts.length > 1 && rest.every((x) => this.checker.isArrayType(x) || this.checker.isTupleType(x))) {
        const elOf = (p: string): string | null => {
          const a = p.match(/^rif::Arr<(.+)>\*$/)?.[1];
          if (a) return a;
          const tu = this.tup(p);
          if (tu) return tu.el;
          const ht = this.htup(p);
          if (ht && ht.every((x) => this.sameCpp(x, ht[0]!))) return ht[0]!;
          return null;
        };
        const els = parts.map(elOf);
        if (els.every((x) => x !== null && this.sameCpp(x, els[0]!))) parts = [`rif::Arr<${els[0]}>*`];
        else if (rest.every((x) => this.checker.isTupleType(x) || this.checker.isArrayType(x))) {
          // tuples of different element shapes: an array of the merged element
          const elTypes = rest.flatMap((x) => [...this.typeArgs(x)]);
          const objsEl = elTypes.filter((x) => !this.isUndefinedLike(x));
          if (objsEl.every((x) => this.isPlainObject(x))) parts = [`rif::Arr<${this.shapeCpp((this.checker as unknown as { getUnionType(types: ts.Type[]): ts.Type }).getUnionType(objsEl), node, objsEl)}>*`];
          else if (objsEl.every((x) => this.checker.isTupleType(x) || this.checker.isArrayType(x))) {
            const inner = this.cpp((this.checker as unknown as { getUnionType(types: ts.Type[]): ts.Type }).getUnionType(objsEl), node);
            parts = [`rif::Arr<${inner}>*`];
          }
        }
      }
      // a tuple beside an array of its element type: the array holds both
      parts = parts.filter((p) => {
        const tu = this.tup(p);
        return !tu || !parts.some((q) => this.sameCpp(q, `rif::Arr<${tu.el}>*`));
      });
      let base: string;
      if (parts.length === 1) base = parts[0]!;
      else if (parts.every((p) => p === "bool")) base = "bool";
      else if (parts.length === 2) {
        const [a, b] = parts.includes("double") ? ["double", parts.find((p) => p !== "double")!] : (parts as [string, string]);
        base = `rif::Union<${a}, ${b}>`;
      } else if (parts.length === 3 && !parts.some((p) => p.startsWith("@S") || p.startsWith("rif::Union<"))) {
        // three kinds (`string | LodBand[] | (u, y) => string`): the first, or a union of the other two
        base = `rif::Union<${parts[0]}, rif::Union<${parts[1]}, ${parts[2]}>>`;
      } else if (rest.every((x) => x.flags & ts.TypeFlags.Object && !this.checker.isArrayType(x) && !this.checker.isTupleType(x) && !this.isFunctionType(x))) {
        base = this.shapeCpp(t, node, rest);
      } else {
        this.typeFail(node, `union ${this.checker.typeToString(t)}`);
        return "double";
      }
      return opt ? this.nullable(base) : base;
    }
    if (t.isIntersection()) {
      // `Array.isArray(x)` narrows a readonly array to `readonly T[] & any[]`: the any[] adds nothing
      const anyArr = (x: ts.Type) => this.checker.isArrayType(x) && !!(this.checker.getTypeArguments(x as ts.TypeReference)[0]!.flags & ts.TypeFlags.Any);
      const rest = t.types.filter((x) => !anyArr(x));
      if (rest.length === 1 && rest.length < t.types.length) return this.cpp(rest[0]!, node);
      // `x!` of a type parameter is `T & {}` (NonNullable<T>): the {} adds nothing, and as a struct it would lose T
      const param = rest.filter((x) => !(x.flags & ts.TypeFlags.Object && this.checker.getPropertiesOfType(x).length === 0 && !x.getCallSignatures().length));
      if (param.length === 1 && param[0]!.flags & ts.TypeFlags.TypeParameter) return this.cpp(param[0]!, node);
      return this.shapeCpp(t, node);
    }
    if (t.flags & ts.TypeFlags.Object) {
      if (this.checker.isArrayType(t)) return `rif::Arr<${this.elementCpp(this.typeArgs(t)[0]!, node)}>*`;
      if (this.checker.isTupleType(t)) {
        const target0 = (t as ts.TupleTypeReference).target;
        const all = this.typeArgs(t);
        const restUnknown = target0.hasRestElement && target0.elementFlags[all.length - 1]! & ts.ElementFlags.Rest && all[all.length - 1]!.flags & (ts.TypeFlags.Unknown | ts.TypeFlags.Any);
        const args = restUnknown ? all.slice(0, -1) : all;
        const els = [...new Set(args.map((x) => this.elementCpp(x, node)))];
        const target = restUnknown ? { hasRestElement: false, minLength: Math.min(target0.minLength, args.length), elementFlags: target0.elementFlags.slice(0, -1) } : target0;
        const n = args.length;
        if (els.length === 1 && !target.hasRestElement && target.minLength === n && n >= 1 && n <= 16) return `rif::Tup<${els[0]}, ${n}>`;
        if (els.length === 1) return `rif::Arr<${els[0]}>*`;
        if (els.length === 0) return "rif::Arr<double>*";
        if (!target.hasRestElement && n >= 1 && n <= 16) {
          // a mixed tuple: one C++ type per element, an optional element nullable
          const parts = args.map((x, i) => {
            let c = this.elementCpp(x, node);
            if (c === UNDEF) c = "rif::Opt<double>";
            return target.elementFlags[i]! & ts.ElementFlags.Optional ? this.nullable(c) : c;
          });
          return `rif::HTup<${parts.join(", ")}>`;
        }
        const flat = args.flatMap((x) => (x.isUnion() ? x.types : [x]));
        if (target.hasRestElement && flat.every((x) => this.isPlainObject(x))) {
          // `[...EndItem[], { kind: "paint", ... }]`: an array of the elements' merged struct
          const u = (this.checker as unknown as { getUnionType(types: ts.Type[]): ts.Type }).getUnionType(flat);
          return `rif::Arr<${this.shapeCpp(u, node, flat)}>*`;
        }
        this.typeFail(node, `heterogeneous tuple ${this.checker.typeToString(t)}`);
        return "rif::Arr<double>*";
      }
      const lib = this.libName(t);
      if (lib === "Map" || lib === "ReadonlyMap" || lib === "WeakMap") {
        const [k, v] = this.typeArgs(t);
        return `rif::Map<${this.keyCpp(k!, node)}, ${this.elementCpp(v!, node)}>*`;
      }
      if (lib === "Set" || lib === "ReadonlySet" || lib === "WeakSet") return `rif::Set<${this.keyCpp(this.typeArgs(t)[0]!, node)}>*`;
      if (lib === "Float64Array") return "rif::Arr<double>*";
      if (lib === "ArrayLike" || lib === "ReadonlyArray") {
        const a = t.aliasTypeArguments?.[0] ?? this.typeArgs(t)[0];
        if (a) return `rif::Arr<${this.elementCpp(a, node)}>*`;
      }
      if (lib === "RegExp") return "rif::Regex";
      if (lib === "RegExpMatchArray" || lib === "RegExpExecArray") return "rif::Arr<rif::Str>*";
      if (t.aliasSymbol?.name === "Record" || (t.aliasSymbol?.name === "Readonly" && t.aliasTypeArguments?.[0]?.aliasSymbol?.name === "Record")) {
        const r = t.aliasSymbol.name === "Record" ? t : t.aliasTypeArguments![0]!;
        const [k, v] = r.aliasTypeArguments!;
        const numeric = (x: ts.Type) => !!(x.flags & ts.TypeFlags.NumberLike);
        if (numeric(k!) || (k!.isUnion() && k!.types.every(numeric))) return `rif::Map<double, ${this.elementCpp(v!, node)}>*`;
        if (!(k!.flags & (ts.TypeFlags.StringLike | ts.TypeFlags.Union))) this.typeFail(node, `record key ${this.checker.typeToString(k!)}`);
        return `rif::Rec<${this.elementCpp(v!, node)}>*`;
      }
      const sidx = this.checker.getIndexInfoOfType(t, ts.IndexKind.String);
      if (sidx && t.getProperties().length === 0) return `rif::Rec<${this.elementCpp(sidx.type, node)}>*`;
      const nidx = this.checker.getIndexInfoOfType(t, ts.IndexKind.Number);
      if (nidx && t.getProperties().length === 0 && !this.checker.isArrayType(t) && !this.checker.isTupleType(t)) return `rif::Map<double, ${this.elementCpp(nidx.type, node)}>*`;
      if (this.isFunctionType(t)) return this.fnCpp(t.getCallSignatures()[0]!, node);
      const sym = t.getSymbol();
      const cd = sym?.declarations?.find(ts.isClassDeclaration);
      if (cd) {
        if (this.isSeam(cd)) return `${cd.name!.text}*`;
        if (this.inGenerator(cd)) return `${this.className(cd)}*`;
      }
      if (lib && lib !== "__object" && lib !== "__type") {
        this.typeFail(node, `library type ${lib}`);
        return "double";
      }
      // { ...record, a, b }: TypeScript types it by the named members alone and drops the
      // record's index signature, but the value holds every key of the record
      const lit = sym?.declarations?.find(ts.isObjectLiteralExpression);
      if (lit) {
        for (const p of lit.properties) {
          if (!ts.isSpreadAssignment(p)) continue;
          const from = this.cpp(this.checker.getTypeAtLocation(p.expression), p.expression);
          if (/^rif::Rec<.+>\*$/.test(this.nonNull(from))) return this.nonNull(from);
        }
      }
      return this.shapeCpp(t, node);
    }
    if (t.flags & ts.TypeFlags.Unknown) return "rif::Unit";
    if (t.flags & ts.TypeFlags.NonPrimitive) return "rif::Obj";
    if (t.flags & ts.TypeFlags.Any) {
      this.typeFail(node, "any");
      return "double";
    }
    this.typeFail(node, `type ${this.checker.typeToString(t)}`);
    return "double";
  }

  private typeErrors = new Set<string>();
  /**
   * A Set's element or a Map's key. A union of object types (`LodPart | LodRect`) is one
   * merged struct in C++, and every value stored as one is a copy: identity, which is
   * what such a collection is for, would be lost. Refused: keep a collection per type.
   */
  private keyCpp(k: ts.Type, node: ts.Node | undefined): string {
    const c = this.cpp(k, node);
    const nn = this.checker.getNonNullableType(k);
    const objects = nn.isUnion() ? nn.types.filter((x) => (x.flags & ts.TypeFlags.Object) !== 0 && !this.checker.isArrayType(x) && !this.checker.isTupleType(x)) : [];
    if (objects.length > 1 && /^@S\d+@\*$|^S_\w+\*$/.test(c)) this.typeFail(node, `a Set or Map keyed by a union of object types (${this.checker.typeToString(nn)}): C++ copies each key into one merged struct, losing identity; keep one collection per type`);
    return c;
  }

  private typeFail(node: ts.Node | undefined, what: string): void {
    const at = node ? this.where(node) : "?";
    const key = `${at}: unsupported type ${what}${node ? `: ${node.getText().slice(0, 60).replace(/\s+/g, " ")}` : ""}`;
    if (!this.typeErrors.has(key)) {
      this.typeErrors.add(key);
      this.errors.push(key);
    }
  }

  /** An element's type: undefined in an array element is the element's nullable form. */
  private elementCpp(t: ts.Type, node?: ts.Node): string {
    // `[]` typed never[]: an array that holds nothing (any array type takes it)
    if (t.flags & ts.TypeFlags.Never) return "rif::Unit";
    return this.cpp(t, node);
  }

  private fnCpp(sig: ts.Signature, node?: ts.Node): string {
    const params = sig.getParameters().map((p) => {
      const d = p.valueDeclaration;
      const pt = this.checker.getTypeOfSymbol(p);
      const c = this.guardedCpp(d) ?? this.cpp(pt, node);
      const opt = d && ts.isParameter(d) && (d.questionToken || d.initializer);
      return opt ? this.nullable(c === UNDEF ? "double" : c) : c;
    });
    let ret = this.cpp(sig.getReturnType(), node);
    if (ret === UNDEF) ret = "void";
    return `rif::Fn<${ret}(${params.join(", ")})>`;
  }

  // shapes

  private shapeCpp(t: ts.Type, node?: ts.Node, parts?: ts.Type[]): string {
    const known = this.shapeOfType.get(t);
    if (known !== undefined) return `@S${known}@*`;
    const id = this.shapes.length;
    const shape: Shape = { id, fields: [], names: new Set(), key: "", canonical: id, hint: "", merged: !!parts && parts.length > 1 };
    this.shapes.push(shape);
    this.shapeOfType.set(t, id);
    const name = this.namedTypeName(t);
    if (name) shape.names.add(name);
    const props: Array<{ name: string; sym?: ts.Symbol; types?: ts.Type[]; optional: boolean }> = parts ? this.mergedProps(parts) : this.checker.getPropertiesOfType(t).map((p) => ({ name: p.name, sym: p, optional: !!(p.flags & ts.SymbolFlags.Optional) }));
    for (const p of props) {
      if (p.name.startsWith("__@") || /^\d/.test(p.name)) {
        this.typeFail(node, `property name ${p.name}`);
        continue;
      }
      // getUnionType is the checker's own, not in the public typings
      const pt = p.types ? (this.checker as unknown as { getUnionType(types: ts.Type[]): ts.Type }).getUnionType(p.types) : this.checker.getTypeOfSymbol(p.sym!);
      let c = this.cpp(pt, node);
      if (c === UNDEF) c = "rif::Opt<double>";
      if (p.optional) c = this.nullable(c);
      let cname = /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(p.name) ? CppTranspiler.escape(p.name) : `p_${p.name.replace(/[^A-Za-z0-9_]/g, "_")}`;
      while (shape.fields.some((f) => f.cname === cname)) cname += "_";
      shape.fields.push({ name: p.name, cname, cpp: c });
    }
    shape.key = shape.fields.map((f) => `${f.name}:${f.cpp}`).sort().join(";");
    const same = this.shapes.find((s) => s.id !== id && s.canonical === s.id && s.key === shape.key && s.key !== "");
    if (same) {
      shape.canonical = same.id;
      for (const n of shape.names) same.names.add(n);
      if (shape.merged) same.merged = true;
    }
    shape.hint = shape.fields.map((f) => f.name).join("_") || "empty";
    return `@S${id}@*`;
  }

  /** A union of object types as one struct: every member's fields, optional unless every member has it. */
  private mergedProps(parts: ts.Type[]): Array<{ name: string; sym?: ts.Symbol; types?: ts.Type[]; optional: boolean }> {
    const byName = new Map<string, { types: ts.Type[]; count: number; optional: boolean }>();
    for (const p of parts) {
      for (const s of this.checker.getPropertiesOfType(p)) {
        const e = byName.get(s.name) ?? { types: [], count: 0, optional: false };
        e.types.push(this.checker.getTypeOfSymbol(s));
        e.count++;
        e.optional ||= !!(s.flags & ts.SymbolFlags.Optional);
        byName.set(s.name, e);
      }
    }
    return [...byName].map(([name, e]) => ({ name, types: e.types, optional: e.optional || e.count < parts.length }));
  }

  private namedTypeName(t: ts.Type): string | null {
    const alias = t.aliasSymbol;
    if (alias && alias.declarations?.some((d) => this.inGenerator(d) || this.isSeam(d))) return alias.name;
    const sym = t.getSymbol();
    if (sym && sym.flags & ts.SymbolFlags.Interface && sym.declarations?.some((d) => this.inGenerator(d))) return sym.name;
    return null;
  }

  private canon(id: number): Shape {
    let s = this.shapes[id]!;
    while (s.canonical !== s.id) s = this.shapes[s.canonical]!;
    return s;
  }

  /** Final struct names: a named type's name (the first alphabetically), else its field list. */
  private nameShapes(): void {
    const used = new Set<string>(["MeshBuilder", ...[...this.reachedClasses].map((c) => this.className(c))]);
    const roots = this.shapes.filter((s) => s.canonical === s.id).sort((a, b) => a.id - b.id);
    for (const s of roots) {
      const named = [...s.names].sort();
      let base = named[0] ?? `S_${s.hint}`;
      if (base.length > 60) base = `S_${crypto.createHash("sha1").update(s.key).digest("hex").slice(0, 10)}`;
      let name = CppTranspiler.escape(base);
      for (let i = 2; used.has(name); i++) name = `${base}_${i}`;
      used.add(name);
      this.shapeNames.set(s.id, name);
    }
  }

  private shapeId(cpp: string): number | null {
    const m = cpp.match(/^@S(\d+)@\*$/);
    return m ? this.canon(Number(m[1])).id : null;
  }

  private sameCpp(a: string, b: string): boolean {
    return this.normalize(a) === this.normalize(b);
  }

  private normalize(cpp: string): string {
    return cpp.replace(/@S(\d+)@/g, (_, id) => `@S${this.canon(Number(id)).id}@`);
  }

  // ---------------------------------------------------------------------------
  // Conversion between storage types

  coerce(code: string, from: string, to: string, node?: ts.Node): string {
    if (to === "void" || to === "auto") return code;
    if (this.sameCpp(from, to)) return code;
    if (from === UNDEF) return `rif::undef<${to}>()`;
    if (to === UNDEF) return code;
    // optional <-> plain
    if (to === `rif::Opt<${from}>`) return `${to}(${code})`;
    if (from === `rif::Opt<${to}>`) return `rif::val(${code})`;
    if (from === "rif::Opt<double>" && to === "rif::Opt<bool>") return code;
    // unions
    const fu = this.unionParts(from);
    if (fu) {
      // one member is the target: when the other converts to it too (`Band | [y0, y1, mat]` to
      // Band), the value may be either, and the tag decides; otherwise the checker narrowed it
      const same = this.sameCpp(fu[0], to) ? 0 : this.sameCpp(fu[1], to) ? 1 : -1;
      if (same >= 0) {
        const v = this.tmp("u");
        const other = this.tryCoerce(`${v}.${same ? "a" : "b"}`, fu[1 - same]!, to);
        if (other !== null) return `[&](const auto& ${v}) { return ${v}.is${same ? "B" : "A"}() ? ${v}.${same ? "b" : "a"} : ${other}; }(${code})`;
        return `(${code}).${same ? "b" : "a"}`;
      }
    }
    const tu = this.unionParts(to);
    if (tu) {
      if (this.sameCpp(tu[0], from) || this.sameCpp(tu[1], from)) return `${to}(${code})`;
      if (from.startsWith("rif::Fn<") && tu[1].startsWith("rif::Fn<")) return `${to}(${tu[1]}(${code}))`;
    }
    // mixed tuples of convertible elements
    const fh = this.htup(from), th = this.htup(to);
    if (fh && th) {
      const v = this.tmp("h");
      const els = th.map((tc, i) => (i < fh.length ? this.coerce(`rif::hget<${i}>(${v})`, fh[i]!, tc, node) : `rif::undef<${tc}>()`));
      return `[&](const auto& ${v}) { return ${to}::of(${els.join(", ")}); }(${code})`;
    }
    // shapes
    const fs = this.shapeId(from), tsId = this.shapeId(to);
    if (fs !== null && tsId !== null) return `${this.conversion(fs, tsId)}(${code})`;
    // a record of other values (a palette of one material struct as another's): a copy
    const fr = from.match(/^rif::Rec<(.+)>\*$/);
    const tr = to.match(/^rif::Rec<(.+)>\*$/);
    if (fr && tr) {
      const v = this.tmp("r");
      return `[&](${from} ${v}) { if (!${v}) return (${to})nullptr; auto* ${v}o = rif::Rec<${tr[1]}>::make(); ${v}->each([&](const rif::Str& _k, ${fr[1]}& _v) { ${v}o->set(_k, ${this.coerce("_v", fr[1]!, tr[1]!, node)}); }); return ${v}o; }(${code})`;
    }
    // a map of other values: a copy
    const fm = from.match(/^rif::Map<(.+)>\*$/), tm = to.match(/^rif::Map<(.+)>\*$/);
    if (fm && tm) {
      const [fk, fv] = this.splitTop(fm[1]!), [tk, tv] = this.splitTop(tm[1]!);
      if (this.sameCpp(fk!, tk!)) {
        const v = this.tmp("m");
        return `[&](${from} ${v}) { if (!${v}) return (${to})nullptr; auto* ${v}o = ${to.slice(0, -1)}::make(); ${v}->each([&](const ${fk}& _k, ${fv}& _v) { ${v}o->set(_k, ${this.coerce("_v", fv!, tv!, node)}); }); return ${v}o; }(${code})`;
      }
    }
    // a record as a struct (`Object.fromEntries` of known keys): the fields present
    if (fr && tsId !== null) {
      const v = this.tmp("r");
      const sets = this.canon(tsId).fields.map((f) => {
        const target = f.cpp.startsWith("rif::Opt<") ? this.nonNull(f.cpp) : f.cpp;
        const val = this.coerce(`rif::getOr(${v}, ${this.str(f.name)})`, fr[1]!, target, node);
        return `if (${v}->has(${this.str(f.name)})) ${v}o->${f.cname} = ${target === f.cpp ? val : `${f.cpp}(${val})`};`;
      });
      return `[&](${from} ${v}) { if (!${v}) return (${to})nullptr; auto* ${v}o = rif::make<${to.slice(0, -1)}>(); ${sets.join(" ")} return ${v}o; }(${code})`;
    }
    // a literal's struct as a record (a table written as an object literal): the keys it has. A
    // struct merged from several literals (one livery's palette among others') holds the others'
    // keys absent - null or an empty Opt - and a record must not gain them
    if (fs !== null && tr) {
      const v = this.tmp("r");
      const sets = this.canon(fs).fields.map((f) => {
        const set = (val: string, c: string) => `${v}->set(${this.str(f.name)}, ${this.coerce(val, c, tr[1]!, node)});`;
        if (f.cpp.startsWith("rif::Opt<")) return `if (_s->${f.cname}.has) ${set(`_s->${f.cname}.v`, this.nonNull(f.cpp))}`;
        if (f.cpp === "rif::Str" || f.cpp.endsWith("*") || f.cpp.startsWith("rif::Fn<")) return `if (!rif::isNullish(_s->${f.cname})) ${set(`_s->${f.cname}`, f.cpp)}`;
        return set(`_s->${f.cname}`, f.cpp);
      });
      return `[&](auto* _s) { if (!_s) return (${to})nullptr; auto* ${v} = ${to.replace(/\*$/, "")}::make(); ${sets.join(" ")} return ${v}; }(${code})`;
    }
    // value tuples and arrays
    const ft = this.tup(from), tt = this.tup(to);
    if (ft && /^rif::Arr<.+>\*$/.test(to)) {
      const el = to.match(/^rif::Arr<(.+)>\*$/)![1]!;
      if (this.sameCpp(el, ft.el)) return `rif::toArr(${code})`;
    }
    if (tt && /^rif::Arr<.+>\*$/.test(from)) {
      const el = from.match(/^rif::Arr<(.+)>\*$/)![1]!;
      if (this.sameCpp(el, tt.el)) return `rif::toTup<${tt.n}>(${code})`;
    }
    // an empty literal's never[] as any array
    if (from === "rif::Arr<rif::Unit>*" && /^rif::Arr<.+>\*$/.test(to)) return `[&](auto*) { return ${to.slice(0, -1)}::make(); }(${code})`;
    // arrays of convertible elements
    const fa = from.match(/^rif::Arr<(.+)>\*$/), ta = to.match(/^rif::Arr<(.+)>\*$/);
    if (fa && ta) {
      const v = this.tmp("v");
      return `rif::convArr<${ta[1]}>(${code}, [](${fa[1]} ${v}) { return ${this.coerce(v, fa[1]!, ta[1]!, node)}; })`;
    }
    // tuples and arrays of convertible elements, element by element
    const elsOf = (c: string, n: number): string[] | null => {
      const tu = this.tup(c);
      if (tu) return Array.from({ length: tu.n }, () => tu.el);
      const ht = this.htup(c);
      if (ht) return ht;
      const a = c.match(/^rif::Arr<(.+)>\*$/);
      if (a) return Array.from({ length: n }, () => a[1]!);
      return null;
    };
    const readOf = (c: string, v: string, i: number): string => (this.tup(c) ? `${v}.d[${i}]` : this.htup(c) ? `rif::hget<${i}>(${v})` : `rif::at(${v}, ${i})`);
    if ((ft || fh || fa) && (tt || th) && !(fa && !(tt || th))) {
      const n = tt ? tt.n : th!.length;
      const fe = elsOf(from, n)!;
      const te = elsOf(to, n)!;
      const v = this.tmp("t");
      const items = te.map((c, i) => (i < fe.length ? this.coerce(readOf(from, v, i), fe[i]!, c, node) : `rif::undef<${c}>()`));
      return tt ? `[&](const auto& ${v}) { return ${to}{{${items.join(", ")}}}; }(${code})` : `[&](const auto& ${v}) { return ${to}::of(${items.join(", ")}); }(${code})`;
    }
    if ((ft || fh) && ta) {
      const fe = elsOf(from, 0)!;
      const v = this.tmp("t");
      return `[&](const auto& ${v}) { return rif::Arr<${ta[1]}>::of({${fe.map((c, i) => this.coerce(readOf(from, v, i), c, ta[1]!, node)).join(", ")}}); }(${code})`;
    }
    // a class pointer to its base class
    if (from.endsWith("*") && to.endsWith("*") && this.isBaseClass(to.slice(0, -1), from.slice(0, -1))) return code;
    // `object`: identity only
    if (to === "rif::Obj" && from.endsWith("*")) {
      // an identity (a Set's or Map's key typed `object`) taken from a merged union's copy
      const sid = this.shapeId(from);
      if (sid !== null && this.canon(sid).merged)
        this.typeFail(node, "an object identity taken from a union of object types: C++ copied the object into one merged struct (type each piece on its own, e.g. annotate a map's result)");
      return `static_cast<rif::Obj>(${code})`;
    }
    // a class instance as a structural type (`Pick<MeshBuilder, "quad">`): its methods bound, its fields read
    if (tsId !== null && /^[A-Za-z_]\w*\*$/.test(from)) {
      const cls = this.classDecl(from.slice(0, -1));
      if (cls) {
        const v = this.tmp("c");
        const clsType = this.checker.getTypeAtLocation(cls);
        const sets: string[] = [];
        for (const f of this.canon(tsId).fields) {
          const prop = this.checker.getPropertyOfType(clsType, f.name);
          const decl = prop?.declarations?.[0];
          if (!prop || !decl) {
            if (f.cpp.startsWith("rif::Opt<")) continue;
            return this.fail(node ?? cls, `field ${f.name} of ${from}`).code;
          }
          if (ts.isMethodDeclaration(decl) || ts.isMethodSignature(decl)) {
            const fn = f.cpp.startsWith("rif::Opt<") ? this.nonNull(f.cpp) : f.cpp;
            sets.push(`${v}o->${f.cname} = ${fn}([${v}](auto... a) { return ${v}->${CppTranspiler.escape(f.name)}(a...); });`);
          } else {
            const pc = this.cpp(this.checker.getTypeOfSymbolAtLocation(prop, cls), cls);
            sets.push(`${v}o->${f.cname} = ${this.coerce(`${v}->${CppTranspiler.escape(f.name)}`, pc, f.cpp, node)};`);
          }
        }
        return `[&](${from} ${v}) { if (!${v}) return (${to})nullptr; auto* ${v}o = rif::make<${to.slice(0, -1)}>(); ${sets.join(" ")} return ${v}o; }(${code})`;
      }
    }
    // a union to a union: arm by arm, so neither arm is dropped (`S | boolean` to `T | boolean`
    // keeps the boolean; taking it through the member S converts to would read `.a` of a bool)
    if (fu && tu) {
      const v = this.tmp("u");
      const a = this.tryCoerce(`${v}.a`, fu[0], to), b = this.tryCoerce(`${v}.b`, fu[1], to);
      if (a !== null && b !== null) return `[&](const auto& ${v}) { return ${v}.isA() ? ${to}(${a}) : ${v}.isB() ? ${to}(${b}) : ${to}(); }(${code})`;
    }
    // a union taking the value through a member it converts to: the same type first
    if (tu) {
      const same = [tu[0], tu[1]].indexOf(from);
      if (same >= 0) return same === 1 && from.startsWith("rif::Fn<") ? `${to}(${from}(${code}))` : `${to}(${code})`;
      for (const [i, m] of [tu[0], tu[1]].entries()) {
        const c = this.tryCoerce(code, from, m);
        if (c !== null) return i === 1 && m.startsWith("rif::Fn<") ? `${to}(${m}(${c}))` : `${to}(${c})`;
      }
    }
    if (fu) {
      const v = this.tmp("u");
      const a = this.tryCoerce(`${v}.a`, fu[0], to), b = this.tryCoerce(`${v}.b`, fu[1], to);
      if (a !== null && b !== null) return `[&](const auto& ${v}) { return ${v}.isA() ? ${a} : ${b}; }(${code})`;
      if (a !== null) return this.coerce(`(${code}).a`, fu[0], to, node);
      if (b !== null) return this.coerce(`(${code}).b`, fu[1], to, node);
    }
    if (from.startsWith("rif::Fn<") && to.startsWith("rif::Fn<")) return this.fnAdapter(code, from, to);
    // an optional value as a pointer type (an optional tuple field as another struct's array): null while undefined
    if (from.startsWith("rif::Opt<") && (to.endsWith("*"))) {
      const inner = this.nonNull(from);
      const c = this.tryCoerce("_o.v", inner, to);
      if (c !== null) return `[&](const auto& _o) -> ${to} { if (!_o.has) return nullptr; return ${c}; }(${code})`;
    }
    // a JS-only value (`unknown`, a three.js option bag): evaluated, then dropped
    if (to === "rif::Unit") return `((void)(${code}), rif::Unit{})`;
    if (from === "double" && to === "bool") return `rif::truthy(${code})`;
    if (from === "bool" && to === "double") return `double(${code})`;
    if (from === "rif::Opt<double>" && to === "bool") return `rif::truthy(${code})`;
    if (to.startsWith("T_") || from.startsWith("T_")) return code;
    if (node) this.fail(node, `conversion ${this.normalize(from)} -> ${this.normalize(to)}`);
    else this.errors.push(`?: conversion ${this.normalize(from)} -> ${this.normalize(to)}${this.convCtx}`);
    return code;
  }

  /** `coerce`, or null (and no error) where the conversion is not supported. */
  private tryCoerce(code: string, from: string, to: string): string | null {
    const n = this.errors.length;
    const c = this.coerce(code, from, to);
    if (this.errors.length > n) {
      this.errors.length = n;
      return null;
    }
    return c;
  }

  /** The reached class (or seam class) of a C++ class name. */
  private classDecl(name: string): ts.ClassDeclaration | undefined {
    for (const c of this.reachedClasses) if (this.className(c) === name) return c;
    for (const f of this.seamFiles) {
      const sf = this.program.getSourceFile(f);
      const c = sf?.statements.find((st): st is ts.ClassDeclaration => ts.isClassDeclaration(st) && st.name?.text === name);
      if (c) return c;
    }
    return undefined;
  }

  /** Whether the class (or seam class) named `base` is a base of the one named `derived`. */
  private isBaseClass(base: string, derived: string): boolean {
    const decl = (name: string): ts.ClassDeclaration | undefined => this.classDecl(name);
    for (let c = decl(derived); c; c = this.baseOf(c) ?? undefined) {
      const b = this.baseOf(c);
      if (!b) return false;
      const bn = this.inGenerator(b) ? this.className(b) : b.name?.text;
      if (bn === base) return true;
    }
    return false;
  }

  /** The function converting one struct to another; `fresh` for an object nothing else holds, copied without the memo. */
  private conversion(from: number, to: number, fresh = false): string {
    const key = `${from}>${to}`;
    let c = this.conversions.get(key);
    if (!c) {
      c = { from, to, name: `conv_${from}_${to}` };
      this.conversions.set(key, c);
      // fields needing nested conversions register theirs now, while names may still be taken
      const fFields = this.canon(from).fields;
      for (const f of this.canon(to).fields) {
        const src = fFields.find((x) => x.name === f.name);
        this.convCtx = ` (field ${f.name} of ${this.shapeWhere(this.canon(from))} -> ${this.shapeWhere(this.canon(to))})`;
        if (src) this.coerce("x", src.cpp, f.cpp);
        this.convCtx = "";
      }
    }
    if (fresh) c.fresh = true;
    return fresh ? `${c.name}_fresh` : c.name;
  }

  private emitConversions(): string {
    const out: string[] = [];
    const protos: string[] = [];
    const done = new Set<string>();
    for (;;) {
      const todo = [...this.conversions.values()].filter((c) => !done.has(c.name));
      if (!todo.length) break;
      for (const c of todo) {
        done.add(c.name);
        const from = this.canon(c.from), to = this.canon(c.to);
        const lines = to.fields.map((f) => {
          const src = from.fields.find((x) => x.name === f.name);
          if (!src) return null;
          this.convCtx = ` (field ${f.name} of ${this.shapeWhere(from)} -> ${this.shapeWhere(to)})`;
          const read = `s->${src.cname}`;
          if (src.cpp.startsWith("rif::Opt<") && !f.cpp.startsWith("rif::Opt<")) return `  if (${read}.has) o->${f.cname} = ${this.coerce(`${read}.v`, this.nonNull(src.cpp), f.cpp)};`;
          return `  o->${f.cname} = ${this.coerce(read, src.cpp, f.cpp)};`;
        }).filter(Boolean);
        this.convCtx = "";
        protos.push(`inline @S${to.id}@* ${c.name}(@S${from.id}@* s);`);
        // the copy made of the same object before, this build: identity holds as in JavaScript
        out.push(`inline @S${to.id}@* ${c.name}(@S${from.id}@* s) {\n  if (!s) return nullptr;\n  static const char tag = 0;\n  void*& slot = rif::tlConvMemo[rif::ConvKey{s, &tag}];\n  if (slot) return static_cast<@S${to.id}@*>(slot);\n  auto* o = rif::make<@S${to.id}@>();\n  slot = o;\n${lines.join("\n")}\n  return o;\n}`);
        if (c.fresh) {
          protos.push(`inline @S${to.id}@* ${c.name}_fresh(@S${from.id}@* s);`);
          out.push(`inline @S${to.id}@* ${c.name}_fresh(@S${from.id}@* s) {\n  if (!s) return nullptr;\n  auto* o = rif::make<@S${to.id}@>();\n${lines.join("\n")}\n  return o;\n}`);
        }
        this.stats.conversions++;
      }
    }
    // declared first: one conversion calls another for a field
    return [...protos, ...out].join("\n");
  }

  // ---------------------------------------------------------------------------
  // Purity, for evaluation order

  /** Whether evaluating `e` may have an effect another operand could observe. */
  private effectful(e: ts.Node): boolean {
    let found = false;
    const visit = (n: ts.Node): void => {
      if (found) return;
      if (ts.isArrowFunction(n) || ts.isFunctionExpression(n)) return;
      if (ts.isCallExpression(n)) {
        if (!this.pureCall(n)) {
          found = true;
          return;
        }
      } else if (ts.isNewExpression(n)) {
        const t = n.expression.getText();
        if (!["Map", "Set", "Array"].includes(t)) {
          found = true;
          return;
        }
      } else if (ts.isBinaryExpression(n) && n.operatorToken.kind >= ts.SyntaxKind.FirstAssignment && n.operatorToken.kind <= ts.SyntaxKind.LastAssignment) {
        found = true;
        return;
      } else if ((ts.isPrefixUnaryExpression(n) || ts.isPostfixUnaryExpression(n)) && (n.operator === ts.SyntaxKind.PlusPlusToken || n.operator === ts.SyntaxKind.MinusMinusToken)) {
        found = true;
        return;
      }
      this.eachLive(n, visit);
    };
    visit(e);
    return found;
  }

  private pureCall(c: ts.CallExpression): boolean {
    const callee = c.expression;
    if (ts.isPropertyAccessExpression(callee)) {
      const recv = callee.expression;
      if (ts.isIdentifier(recv) && PURE_GLOBALS.has(recv.text) && recv.text !== "Math" ? true : ts.isIdentifier(recv) && recv.text === "Math" && callee.name.text !== "random") return true;
      const rt = this.checker.getTypeAtLocation(recv);
      if ((this.checker.isArrayType(rt) || this.checker.isTupleType(rt)) && ["slice", "concat", "includes", "indexOf", "join"].includes(callee.name.text)) return true;
      if (rt.flags & ts.TypeFlags.StringLike) return true;
      return false;
    }
    if (ts.isIdentifier(callee)) {
      if (PURE_GLOBALS.has(callee.text)) return true;
      const sym = this.resolve(this.checker.getSymbolAtLocation(callee));
      const d = sym?.declarations?.[0];
      const fn = d && this.functionNode(d);
      return !!fn && this.isPureFn(fn);
    }
    return false;
  }

  private functionNode(d: ts.Node): ts.FunctionLikeDeclaration | null {
    if (ts.isFunctionDeclaration(d) && d.body && ts.isSourceFile(d.parent)) return d;
    if (ts.isVariableDeclaration(d) && d.initializer && ts.isVariableStatement(d.parent.parent) && ts.isSourceFile(d.parent.parent.parent)) {
      const i = this.skipParens(d.initializer);
      if (ts.isArrowFunction(i) || ts.isFunctionExpression(i)) return i;
    }
    return null;
  }

  private isPureFn(fn: ts.FunctionLikeDeclaration): boolean {
    const known = this.pureFns.get(fn);
    if (known !== undefined) return known;
    this.pureFns.set(fn, false); // recursion: assume impure
    let pure = true;
    const visit = (n: ts.Node): void => {
      if (!pure) return;
      if (n !== fn && (ts.isArrowFunction(n) || ts.isFunctionExpression(n))) {
        // a closure made inside is a value; calling it later is the impure part
        return;
      }
      if (ts.isCallExpression(n) && !this.pureCall(n)) {
        // pushing onto a local array is local
        const callee = n.expression;
        if (ts.isPropertyAccessExpression(callee) && ts.isIdentifier(callee.expression) && this.isLocalTo(callee.expression, fn) && ["push", "map", "filter", "slice"].includes(callee.name.text) && n.arguments.every((a) => !this.effectful(a))) {
          this.eachLive(n, visit);
          return;
        }
        pure = false;
        return;
      }
      if (ts.isBinaryExpression(n) && n.operatorToken.kind >= ts.SyntaxKind.FirstAssignment && n.operatorToken.kind <= ts.SyntaxKind.LastAssignment) {
        const target = n.left;
        if (!(ts.isIdentifier(target) && this.isLocalTo(target, fn)) && !(ts.isElementAccessExpression(target) && ts.isIdentifier(target.expression) && this.isLocalTo(target.expression, fn))) {
          pure = false;
          return;
        }
      }
      if ((ts.isPrefixUnaryExpression(n) || ts.isPostfixUnaryExpression(n)) && (n.operator === ts.SyntaxKind.PlusPlusToken || n.operator === ts.SyntaxKind.MinusMinusToken)) {
        if (!(ts.isIdentifier(n.operand) && this.isLocalTo(n.operand, fn))) {
          pure = false;
          return;
        }
      }
      if (ts.isNewExpression(n) && !["Map", "Set", "Array"].includes(n.expression.getText())) {
        pure = false;
        return;
      }
      this.eachLive(n, visit);
    };
    if (fn.body) visit(fn.body);
    this.pureFns.set(fn, pure);
    return pure;
  }

  /** Whether an identifier names a variable declared inside `fn` (a local or a parameter). */
  private isLocalTo(id: ts.Identifier, fn: ts.Node): boolean {
    const sym = this.checker.getSymbolAtLocation(id);
    const d = sym?.valueDeclaration;
    if (!d) return false;
    for (let p: ts.Node | undefined = d; p; p = p.parent) if (p === fn) return true;
    return false;
  }

  // ---------------------------------------------------------------------------
  // Closures: which locals are boxed

  /**
   * The module variables a build writes: reassigned inside a function, or a container mutated
   * through them there (`CACHE.set`, `WELLS.get(k)!.push`, `TABLE[k] = v`). JavaScript keeps them
   * across builds; here a build's objects die with its arena, and builds run on several threads. So
   * they are per thread and reset to their initial value at the start of every build
   * (`resetBuildState`): a cache starts empty, a WeakMap never meets a dead key's address again.
   */
  private buildStateSymbols(): Set<ts.Symbol> {
    const out = new Set<ts.Symbol>();
    const MUTATORS = new Set(["set", "add", "delete", "clear", "push", "pop", "shift", "unshift", "splice", "sort", "reverse", "fill", "copyWithin"]);
    // calls that hand back a new value, so what is done to it does not reach the receiver
    const COPIES = new Set(["slice", "map", "filter", "concat", "flatMap", "flat", "keys", "values", "entries", "toSorted", "toReversed", "join", "split"]);
    const rootOf = (e: ts.Expression): ts.Symbol | undefined => {
      let x: ts.Expression = e;
      for (;;) {
        if (ts.isPropertyAccessExpression(x) || ts.isElementAccessExpression(x) || ts.isNonNullExpression(x) || ts.isParenthesizedExpression(x) || ts.isAsExpression(x)) x = x.expression;
        else if (ts.isCallExpression(x)) {
          if (ts.isPropertyAccessExpression(x.expression) && COPIES.has(x.expression.name.text)) return undefined;
          x = x.expression;
        } else break;
      }
      if (!ts.isIdentifier(x)) return undefined;
      const sym = this.checker.getSymbolAtLocation(x);
      const d = sym?.valueDeclaration;
      if (!d || !ts.isVariableDeclaration(d) || !ts.isIdentifier(d.name)) return undefined;
      const st = d.parent?.parent;
      return st && ts.isVariableStatement(st) && ts.isSourceFile(st.parent) ? sym : undefined;
    };
    const mark = (s: ts.Symbol | undefined) => { if (s) out.add(s); };
    const visit = (n: ts.Node, inFn: boolean): void => {
      const fn = inFn || ts.isFunctionLike(n);
      if (fn) {
        if (ts.isBinaryExpression(n) && n.operatorToken.kind >= ts.SyntaxKind.FirstAssignment && n.operatorToken.kind <= ts.SyntaxKind.LastAssignment) mark(rootOf(n.left));
        else if ((ts.isPrefixUnaryExpression(n) || ts.isPostfixUnaryExpression(n)) && (n.operator === ts.SyntaxKind.PlusPlusToken || n.operator === ts.SyntaxKind.MinusMinusToken)) mark(rootOf(n.operand));
        else if (ts.isCallExpression(n) && ts.isPropertyAccessExpression(n.expression) && MUTATORS.has(n.expression.name.text)) mark(rootOf(n.expression.expression));
      }
      ts.forEachChild(n, (c) => visit(c, fn));
    };
    for (const n of [...this.reachedTop, ...this.reachedMembers, ...this.reachedClasses]) visit(n, false);
    return out;
  }

  /** The `new Map()`s made as a value of a kept cache (see `keptCaches`): they live as long as it does. */
  private readonly keptNews = new Set<ts.Node>();

  /**
   * Of the module variables a build writes, the caches kept from build to build on their thread, as
   * JavaScript keeps them: a const `new Map()` from numbers to numbers, booleans, tuples of numbers or
   * one more such map (`DEPTH.set(y, (row = new Map()))`, a surface's depths by row). Such a map holds
   * no reference into a build's arena, and it lives in the thread's own (`rif::keptArena`). A nested
   * map must be made where it is stored, so that it is made there; anything else is reset.
   */
  private keptCaches(state: Set<ts.Symbol>): Set<ts.Symbol> {
    const VALUE = String.raw`(?:double|bool|rif::Tup<double, \d+>)`;
    const flat = new RegExp(`^rif::Map<double, ${VALUE}>\\*$`), nested = new RegExp(`^rif::Map<double, rif::Map<double, ${VALUE}>\\*>\\*$`);
    const emptyMap = (x: ts.Expression | undefined): x is ts.NewExpression => !!x && ts.isNewExpression(x) && ts.isIdentifier(x.expression) && x.expression.text === "Map" && !x.arguments?.length;
    const out = new Set<ts.Symbol>(), rows = new Set<ts.Symbol>();
    for (const sym of state) {
      const d = sym.valueDeclaration as ts.VariableDeclaration;
      if (!(ts.getCombinedNodeFlags(d) & ts.NodeFlags.Const) || !emptyMap(d.initializer)) continue;
      const c = this.normalize(this.storageOfSymbol(sym, d.name));
      if (flat.test(c)) out.add(sym);
      else if (nested.test(c)) { out.add(sym); rows.add(sym); }
    }
    const news = new Map<ts.Symbol, ts.Node[]>();
    const visit = (n: ts.Node): void => {
      if (ts.isIdentifier(n)) {
        const sym = this.checker.getSymbolAtLocation(n);
        const access = n.parent;
        if (sym && rows.has(sym) && access !== sym.valueDeclaration && !ts.isImportSpecifier(access)) {
          const call = ts.isPropertyAccessExpression(access) && access.expression === n && ts.isCallExpression(access.parent) && access.parent.expression === access ? access.parent : null;
          const method = call ? (access as ts.PropertyAccessExpression).name.text : "";
          if (method === "set") {
            let v = this.skipParens(call!.arguments[1]!);
            if (ts.isBinaryExpression(v) && v.operatorToken.kind === ts.SyntaxKind.EqualsToken) v = this.skipParens(v.right);
            if (emptyMap(v)) news.set(sym, [...(news.get(sym) ?? []), v]);
            else out.delete(sym);
          } else if (method !== "get" && method !== "has") out.delete(sym);
        }
      }
      ts.forEachChild(n, visit);
    };
    for (const n of [...this.reachedTop, ...this.reachedMembers, ...this.reachedClasses]) visit(n);
    for (const [sym, nodes] of news) if (out.has(sym)) for (const n of nodes) this.keptNews.add(n);
    return out;
  }

  private analyzeCaptures(root: ts.Node): void {
    const assigned = new Map<ts.Symbol, ts.Node[]>();
    const captured = new Set<ts.Symbol>();
    const fnOf = (n: ts.Node): ts.Node | undefined => {
      for (let p: ts.Node | undefined = n.parent; p; p = p.parent) if (ts.isFunctionLike(p)) return p;
      return undefined;
    };
    const declFn = (sym: ts.Symbol): ts.Node | undefined => {
      const d = sym.valueDeclaration;
      if (!d) return undefined;
      if (ts.isParameter(d)) return d.parent;
      return fnOf(d);
    };
    const markAssign = (target: ts.Expression, at: ts.Node) => {
      if (ts.isIdentifier(target)) {
        const sym = this.checker.getSymbolAtLocation(target);
        if (sym) assigned.set(sym, [...(assigned.get(sym) ?? []), at]);
      } else if (ts.isArrayLiteralExpression(target)) {
        for (const el of target.elements) markAssign(el, at);
      } else if (ts.isObjectLiteralExpression(target)) {
        for (const p of target.properties) if (ts.isShorthandPropertyAssignment(p)) markAssign(p.name, at);
      } else if (ts.isElementAccessExpression(target) && this.isTupleCpp(target.expression)) {
        // `nv[0] += ...` of a tuple, a value in C++: a write of the variable that holds it
        markAssign(this.skipParens(target.expression), at);
      }
    };
    const visit = (n: ts.Node): void => {
      if (ts.isBinaryExpression(n) && n.operatorToken.kind >= ts.SyntaxKind.FirstAssignment && n.operatorToken.kind <= ts.SyntaxKind.LastAssignment) markAssign(n.left, n);
      if ((ts.isPrefixUnaryExpression(n) || ts.isPostfixUnaryExpression(n)) && (n.operator === ts.SyntaxKind.PlusPlusToken || n.operator === ts.SyntaxKind.MinusMinusToken)) markAssign(n.operand, n);
      if (ts.isIdentifier(n)) {
        const sym = this.checker.getSymbolAtLocation(n);
        if (sym && sym.valueDeclaration && !(sym.flags & ts.SymbolFlags.Property)) {
          const df = declFn(sym);
          const uf = fnOf(n);
          if (df && uf && df !== uf && this.isInside(uf, df)) captured.add(sym);
        }
      }
      this.eachLive(n, visit);
    };
    visit(root);
    for (const sym of captured) {
      const at = assigned.get(sym);
      if (!at?.length) continue;
      const d = sym.valueDeclaration!;
      // a for loop's own counter, stepped only by its incrementor: each closure keeps
      // its iteration's value, as JavaScript's per-iteration binding does
      if (ts.isVariableDeclaration(d) && ts.isVariableDeclarationList(d.parent) && ts.isForStatement(d.parent.parent)) {
        const loop = d.parent.parent;
        if (at.every((a) => loop.incrementor && this.isInside(a, loop.incrementor))) continue;
      }
      this.boxed.add(sym);
    }
  }

  private isInside(n: ts.Node, outer: ts.Node): boolean {
    for (let p: ts.Node | undefined = n; p; p = p.parent) if (p === outer) return true;
    return false;
  }

  // ---------------------------------------------------------------------------
  // Tuples are values in C++: a write to an element must be one nothing else sees

  /** Whether `e` is a fixed tuple (a value in C++; see `cpp`), asked of the checker alone. */
  private isTupleCpp(e: ts.Expression): boolean {
    const t = this.checker.getNonNullableType(this.checker.getTypeAtLocation(e));
    if (!this.checker.isTupleType(t)) return false;
    const target = (t as ts.TupleTypeReference).target;
    return !target.hasRestElement && target.minLength === this.typeArgs(t).length;
  }

  private loopOf(n: ts.Node, stop: ts.Node): ts.Node[] {
    const out: ts.Node[] = [];
    for (let p = n.parent; p && p !== stop; p = p.parent) {
      if (ts.isForStatement(p) || ts.isForOfStatement(p) || ts.isForInStatement(p) || ts.isWhileStatement(p) || ts.isDoStatement(p)) out.push(p);
      // a callback of forEach/map runs once per element: a loop as well
      if ((ts.isArrowFunction(p) || ts.isFunctionExpression(p)) && ts.isCallExpression(p.parent)) out.push(p);
    }
    return out;
  }

  private enclosingFn(n: ts.Node): ts.Node | undefined {
    for (let p = n.parent; p; p = p.parent) if (ts.isFunctionLike(p)) return p;
    return undefined;
  }

  /** Whether `e` makes a tuple nothing else holds: a literal, or a call of a function that returns one. */
  private fresh(e: ts.Expression, seen = new Set<ts.Node>()): boolean {
    e = this.skipParens(e);
    if (ts.isAsExpression(e) || ts.isNonNullExpression(e)) return this.fresh(e.expression, seen);
    if (ts.isArrayLiteralExpression(e)) return true;
    if (ts.isConditionalExpression(e)) return this.fresh(e.whenTrue, seen) && this.fresh(e.whenFalse, seen);
    if (ts.isCallExpression(e)) {
      const callee = this.skipParens(e.expression);
      if (ts.isPropertyAccessExpression(callee) && ["map", "slice", "concat", "filter"].includes(callee.name.text)) return true;
      if (!ts.isIdentifier(callee)) return false;
      const sym = this.resolve(this.checker.getSymbolAtLocation(callee));
      const d = sym?.declarations?.[0];
      const fn = d && (ts.isFunctionDeclaration(d) ? d : this.functionNode(d));
      if (!fn?.body || seen.has(fn)) return false;
      seen.add(fn);
      if (!ts.isBlock(fn.body)) return this.fresh(fn.body, seen);
      let ok = true;
      const visit = (n: ts.Node): void => {
        if (!ok || (n !== fn.body && ts.isFunctionLike(n))) return;
        if (ts.isReturnStatement(n)) ok = !!n.expression && this.fresh(n.expression, seen);
        this.eachLive(n, visit);
      };
      visit(fn.body);
      return ok;
    }
    return false;
  }

  private checkTupleWrites(): void {
    const roots = [...this.reachedTop, ...this.reachedMembers];
    const writes: Array<{ node: ts.Node; base: ts.Expression }> = [];
    const propReads = new Map<ts.Symbol, ts.Node[]>();
    const propStores = new Map<ts.Symbol, ts.Expression[]>();
    const visit = (n: ts.Node): void => {
      let target: ts.Expression | undefined;
      if (ts.isBinaryExpression(n) && n.operatorToken.kind >= ts.SyntaxKind.FirstAssignment && n.operatorToken.kind <= ts.SyntaxKind.LastAssignment) target = this.skipParens(n.left);
      if ((ts.isPrefixUnaryExpression(n) || ts.isPostfixUnaryExpression(n)) && (n.operator === ts.SyntaxKind.PlusPlusToken || n.operator === ts.SyntaxKind.MinusMinusToken)) target = this.skipParens(n.operand);
      if (target && ts.isElementAccessExpression(target) && this.isTupleCpp(target.expression)) writes.push({ node: n, base: this.skipParens(target.expression) });
      if (target && ts.isArrayLiteralExpression(target)) {
        for (const el of target.elements) if (ts.isElementAccessExpression(el) && this.isTupleCpp(el.expression)) writes.push({ node: n, base: this.skipParens(el.expression) });
      }
      // every whole-value read and every store of a tuple-typed property, by its symbol
      if (ts.isPropertyAccessExpression(n) && this.isTupleCpp(n)) {
        const sym = this.checker.getSymbolAtLocation(n.name);
        if (sym) {
          const parent = n.parent;
          const isStore = ts.isBinaryExpression(parent) && parent.left === n && parent.operatorToken.kind === ts.SyntaxKind.EqualsToken;
          if (isStore) propStores.set(sym, [...(propStores.get(sym) ?? []), parent.right]);
          else if (!(ts.isElementAccessExpression(parent) && parent.expression === n)) propReads.set(sym, [...(propReads.get(sym) ?? []), n]);
        }
      }
      if (ts.isObjectLiteralExpression(n)) {
        const ctx = this.checker.getContextualType(n);
        for (const p of n.properties) {
          if (ts.isSpreadAssignment(p)) {
            for (const q of this.checker.getPropertiesOfType(this.checker.getTypeAtLocation(p.expression))) {
              const cp = ctx && this.checker.getPropertyOfType(this.checker.getNonNullableType(ctx), q.name);
              if (cp) propStores.set(cp, [...(propStores.get(cp) ?? []), p.expression]);
            }
            continue;
          }
          const name = p.name && (ts.isIdentifier(p.name) || ts.isStringLiteral(p.name)) ? p.name.text : null;
          const cp = name && ctx ? this.checker.getPropertyOfType(this.checker.getNonNullableType(ctx), name) : undefined;
          if (!cp) continue;
          const init = ts.isPropertyAssignment(p) ? p.initializer : ts.isShorthandPropertyAssignment(p) ? p.name : null;
          if (init) propStores.set(cp, [...(propStores.get(cp) ?? []), init]);
        }
      }
      this.eachLive(n, visit);
    };
    for (const r of roots) visit(r);

    const done = new Set<ts.Symbol>();
    for (const w of writes) {
      const base = w.base;
      if (ts.isIdentifier(base)) {
        const sym = this.checker.getSymbolAtLocation(base);
        if (!sym || done.has(sym)) continue;
        done.add(sym);
        this.checkTupleLocal(sym, base, writes.filter((x) => ts.isIdentifier(x.base) && this.checker.getSymbolAtLocation(x.base) === sym).map((x) => x.node));
      } else if (ts.isPropertyAccessExpression(base)) {
        const sym = this.checker.getSymbolAtLocation(base.name);
        if (!sym || done.has(sym)) continue;
        done.add(sym);
        const reads = propReads.get(sym) ?? [];
        if (reads.length) this.fail(reads[0]!, `tuple property ${sym.name} is written element by element (${this.where(w.node)}) and read whole here: C++ copies it`);
        for (const st of propStores.get(sym) ?? []) if (!this.fresh(st as ts.Expression)) this.fail(st, `tuple property ${sym.name} is written element by element (${this.where(w.node)}) and set here from a tuple something else may hold`);
      } else {
        this.fail(w.node, "an element write into a tuple reached through an expression (C++ holds tuples as values)");
      }
    }
  }

  /** A local tuple written element by element: fresh, never reassigned, and seen by nothing else until the writes are done. */
  private checkTupleLocal(sym: ts.Symbol, at: ts.Identifier, writeNodes: ts.Node[]): void {
    const d = sym.valueDeclaration;
    if (!d || !ts.isVariableDeclaration(d) || !d.initializer || !this.fresh(d.initializer)) {
      this.fail(at, `element write into tuple ${sym.name}, which is not a fresh local (a parameter or a shared tuple; C++ holds tuples as values)`);
      return;
    }
    const fn = this.enclosingFn(d);
    if (!fn) return;
    const lastWrite = Math.max(...writeNodes.map((w) => w.getEnd()));
    // loops inside the variable's own scope run with a new tuple each pass: only the outer ones repeat writes
    const outer = (n: ts.Node) => this.loopOf(n, fn).filter((l) => !this.isInside(d, l));
    const writeLoops = new Set(writeNodes.flatMap(outer));
    for (const w of writeNodes) {
      let f = this.enclosingFn(w);
      while (f && f !== fn && (ts.isArrowFunction(f) || ts.isFunctionExpression(f)) && ts.isCallExpression(f.parent)) f = this.enclosingFn(f);
      if (f !== fn) this.fail(w, `element write into tuple ${sym.name} from a function that may run later`);
    }
    const visit = (n: ts.Node): void => {
      if (ts.isIdentifier(n) && n !== d.name && this.checker.getSymbolAtLocation(n) === sym) {
        const p = n.parent;
        const elementUse = ts.isElementAccessExpression(p) && p.expression === n;
        const lengthUse = ts.isPropertyAccessExpression(p) && p.expression === n && p.name.text === "length";
        const reassigned = ts.isBinaryExpression(p) && p.left === n && p.operatorToken.kind >= ts.SyntaxKind.FirstAssignment && p.operatorToken.kind <= ts.SyntaxKind.LastAssignment;
        if (reassigned) this.fail(p, `tuple ${sym.name} is written element by element and reassigned`);
        else if (!elementUse && !lengthUse) {
          if (n.getStart() < lastWrite) this.fail(n, `tuple ${sym.name} is used whole before its element writes end (C++ would copy it)`);
          else if (outer(n).some((l) => writeLoops.has(l))) this.fail(n, `tuple ${sym.name} is used whole in a loop that writes its elements (C++ would copy it)`);
        }
      }
      this.eachLive(n, visit);
    };
    visit(fn);
  }

  // ---------------------------------------------------------------------------
  // Emission: the whole unit

  transpile(entries: Entry[], members: MemberEntry[] = []): TranspileResult {
    this.reach(entries, members);
    const files = new Set<string>();
    for (const n of [...this.reachedTop, ...this.reachedMembers, ...this.reachedClasses]) files.add(n.getSourceFile().fileName);
    const modules = this.moduleOrder(entries, files);

    for (const s of this.reachedTop) this.analyzeCaptures(s);
    for (const m of this.reachedMembers) this.analyzeCaptures(m);
    this.checkTupleWrites();

    const buildState = this.buildStateSymbols();
    const kept = this.keptCaches(buildState);
    const classes = this.classOrder();
    const classDefs: string[] = [];
    // a class extending the seam's MeshBuilder (skyscrapers.ts TowerMesh) follows rif/mesh_builder.h
    const builderDefs: string[] = [];
    const methodDefs: string[] = [];
    for (const c of classes) {
      const { def, methods } = this.emitClass(c);
      (this.extendsSeam(c) ? builderDefs : classDefs).push(def);
      methodDefs.push(...methods);
      this.stats.classes++;
    }

    const protos: string[] = [];
    const defs: Array<{ ns: string | null; def: string }> = [];
    const vars: string[] = [];
    const externs: string[] = [];
    const templates: string[] = [];
    const inits: string[] = [];
    const resets: string[] = [];
    const resetModules: string[] = [];
    const entryNames = new Map<string, string>();
    for (const file of modules) {
      const ns = this.moduleNs(file);
      const sf = this.program.getSourceFile(file)!;
      const modProtos: string[] = [];
      const modDefs: string[] = [];
      const modVars: string[] = [];
      const modInit: string[] = [];
      const modReset: string[] = [];
      for (const st of sf.statements) {
        if (!this.reachedTop.has(st)) continue;
        if (!ts.isVariableStatement(st) && !ts.isFunctionDeclaration(st)) {
          modInit.push(this.stmt(st, "  ").replace(/\n$/, ""));
          continue;
        }
        if (ts.isFunctionDeclaration(st)) {
          if (!st.body) continue;
          const name = CppTranspiler.escape(st.name!.text);
          const f = this.emitFunction(name, st, ns);
          modProtos.push(f.proto);
          modDefs.push(f.def);
          entryNames.set(`${path.relative(this.genDir, file)}:${st.name!.text}`, `${ns}::${name}`);
          this.stats.functions++;
        } else if (ts.isVariableStatement(st)) {
          for (const d of st.declarationList.declarations) {
            if (!ts.isIdentifier(d.name)) {
              if (st.declarationList.declarations.length !== 1) {
                this.fail(d, "module-level destructuring beside other declarations");
                continue;
              }
              // bound as locals in init() (they shadow the module's names), then stored
              const ids: ts.Identifier[] = [];
              const collect = (b: ts.BindingName): void => {
                if (ts.isIdentifier(b)) ids.push(b);
                else for (const el of b.elements) if (!ts.isOmittedExpression(el)) collect(el.name);
              };
              collect(d.name);
              const stores: string[] = [];
              for (const id of ids) {
                const name = CppTranspiler.escape(id.text);
                modVars.push(`${this.storageOfSymbol(this.checker.getSymbolAtLocation(id)!, id)} ${name}`);
                stores.push(`  ${ns}::${name} = ${name};`);
                entryNames.set(`${path.relative(this.genDir, file)}:${id.text}`, `${ns}::${name}`);
              }
              modInit.push(`  {\n${this.varDecls(st.declarationList, "  ")}${stores.join("\n")}\n  }`);
              continue;
            }
            const name = CppTranspiler.escape(d.name.text);
            const fn = this.functionNode(d);
            if (fn && st.declarationList.flags & ts.NodeFlags.Const) {
              const f = this.emitFunction(name, fn as ts.ArrowFunction, ns);
              modProtos.push(f.proto);
              modDefs.push(f.def);
              entryNames.set(`${path.relative(this.genDir, file)}:${d.name.text}`, `${ns}::${name}`);
              this.stats.functions++;
              continue;
            }
            const sym = this.checker.getSymbolAtLocation(d.name)!;
            const c = this.storageOfSymbol(sym, d.name);
            const state = buildState.has(sym);
            modVars.push(`${state ? "thread_local " : ""}${c} ${name}`);
            if (d.initializer) modInit.push(`  ${name} = ${this.exprTo(d.initializer, c)};`);
            if (state && kept.has(sym)) modReset.push(`  ${name} = rif::keptOr(${name});`);
            else if (state) modReset.push(`  ${name} = ${d.initializer ? this.exprTo(d.initializer, c) : `${c}{}`};`);
            entryNames.set(`${path.relative(this.genDir, file)}:${d.name.text}`, `${ns}::${name}`);
          }
        }
      }
      if (modProtos.length) protos.push(`namespace ${ns} {\n${modProtos.join("\n")}\n}  // namespace ${ns}`);
      if (modVars.length) {
        externs.push(`namespace ${ns} {\n${modVars.map((v) => `extern ${v};`).join("\n")}\n}  // namespace ${ns}`);
        vars.push(`namespace ${ns} {\n${modVars.map((v) => `${v}{};`).join("\n")}\n}  // namespace ${ns}`);
      }
      const templ = modDefs.filter((d) => d.startsWith("template"));
      if (templ.length) templates.push(`namespace ${ns} {\n\n${templ.join("\n\n")}\n\n}  // namespace ${ns}`);
      for (const d of modDefs) if (!d.startsWith("template")) defs.push({ ns, def: d });
      inits.push(`namespace ${ns} {\nvoid init() {\n${modInit.join("\n")}\n}\n}  // namespace ${ns}`);
      if (modReset.length) {
        resets.push(`namespace ${ns} {\nvoid resetState() {\n${modReset.join("\n")}\n}\n}  // namespace ${ns}`);
        resetModules.push(ns);
      }
    }

    const conversions = this.emitConversions();
    if (this.errors.length) throw new TranspileError(`unsupported constructs (${this.errors.length}):\n${[...new Set(this.errors)].join("\n")}`);

    this.nameShapes();
    const structOrder = this.shapes.filter((s) => s.canonical === s.id);
    const structDecls = structOrder.map((s) => `struct @S${s.id}@;`);
    const structDefs = structOrder.map((s) => {
      this.stats.structs++;
      return `struct @S${s.id}@ {\n${s.fields.map((f) => `  ${f.cpp} ${f.cname}{};`).join("\n")}\n};`;
    });
    const classDecls = classes.map((c) => `struct ${this.className(c)};`);

    const lead = `// Generated by tools/cpp-transpile from rail-island-factory's generator/ (docs/guide/cpp-transpiler.md).
// Do not edit: regenerate it.`;
    const warnings = `#if defined(__GNUC__) && !defined(__clang__)
#pragma GCC diagnostic ignored "-Wunused-variable"
#pragma GCC diagnostic ignored "-Wunused-parameter"
#pragma GCC diagnostic ignored "-Wunused-but-set-variable"
#pragma GCC diagnostic ignored "-Wshadow"
#pragma GCC diagnostic ignored "-Wunused-value"
#pragma GCC diagnostic ignored "-Wunused-label"
#pragma GCC diagnostic ignored "-Wparentheses"
#pragma GCC diagnostic ignored "-Wmisleading-indentation"
#elif defined(__clang__)
#pragma clang diagnostic ignored "-Wunused-variable"
#pragma clang diagnostic ignored "-Wunused-parameter"
#pragma clang diagnostic ignored "-Wunused-but-set-variable"
#pragma clang diagnostic ignored "-Wshadow"
#pragma clang diagnostic ignored "-Wunused-lambda-capture"
#pragma clang diagnostic ignored "-Wunused-value"
#pragma clang diagnostic ignored "-Wunused-label"
#pragma clang diagnostic ignored "-Wparentheses"
#elif defined(_MSC_VER)
#pragma warning(disable : 4100 4189 4456 4457 4458 4459)
#endif`;
    let header = `${lead} Modules: ${modules.map((f) => path.relative(this.genDir, f)).join(", ")}.
#pragma once
#include "rif/runtime.h"
#include "rif/model.h"

${warnings}

namespace rif::gen {

${classDecls.join("\n")}
${structDecls.join("\n")}
struct MeshBuilder;

${structDefs.join("\n\n")}

${classDefs.join("\n\n")}

}  // namespace rif::gen

#include "rif/mesh_builder.h"

namespace rif::gen {

${builderDefs.join("\n\n")}

${protos.join("\n\n")}

${externs.join("\n\n")}

void initModules();
/** The module variables builds write, back to their initial values: at the start of every build. */
void resetBuildState();

${conversions}

${methodDefs.filter((d) => d.startsWith("template")).join("\n\n")}

${templates.join("\n\n")}

}  // namespace rif::gen
`;
    const first = `${vars.join("\n\n")}

${inits.join("\n\n")}

/** Every module's constants, once, in the order JavaScript evaluates the modules. */
void initModules() {
  static const bool done = [] {
    rif::ArenaScope scope(rif::permanentArena());
${modules.map((f) => `    ${this.moduleNs(f)}::init();`).join("\n")}
    return true;
  }();
  (void)done;
}

${resets.join("\n\n")}

void resetBuildState() {
  rif::clearConvMemo();
${resetModules.map((ns) => `  ${ns}::resetState();`).join("\n")}
}`;
    // definitions in order, cut into parts of about PART_LINES lines, a namespace reopened where a part starts
    const all = [...methodDefs.filter((d) => !d.startsWith("template")).map((def) => ({ ns: null as string | null, def })), ...defs];
    const chunks: string[][] = [[first]];
    let size = first.split("\n").length;
    let open: string | null = null;
    const close = (c: string[]) => { if (open) c.push(`}  // namespace ${open}`); open = null; };
    for (const d of all) {
      let c = chunks[chunks.length - 1]!;
      if (size > CppTranspiler.PART_LINES) {
        close(c);
        c = [];
        chunks.push(c);
        size = 0;
      }
      if (d.ns !== open) {
        close(c);
        if (d.ns) c.push(`namespace ${d.ns} {`);
        open = d.ns;
      }
      c.push(d.def);
      size += d.def.split("\n").length + 1;
    }
    close(chunks[chunks.length - 1]!);
    const shapes = (x: string) => x.replace(/@S(\d+)@/g, (_, id) => this.shapeNames.get(this.canon(Number(id)).id)!);
    header = shapes(header);
    const parts = chunks.map((c, i) => shapes(`${lead} Part ${i + 1} of ${chunks.length}.
#include "models.h"

${warnings}

namespace rif::gen {

${c.join("\n\n")}

}  // namespace rif::gen
`));
    this.stats.lines = [header, ...parts].reduce((n, x) => n + x.split("\n").length, 0);
    this.stats.parts = parts.length;
    // an entry re-exported from another module (`export { castle } from "./historicalLandmarks.ts"`) names its declaration
    for (const [alias, own] of this.entryAliases) { const n = entryNames.get(own); if (n && !entryNames.has(alias)) entryNames.set(alias, n); }
    return { header, parts, modules: modules.map((f) => path.relative(this.genDir, f)), stats: { ...this.stats }, entryNames };
  }

  /** Modules in JavaScript's evaluation order: imports first, depth first, from the entries. */
  private moduleOrder(entries: Entry[], files: Set<string>): string[] {
    const order: string[] = [];
    const visited = new Set<string>();
    const visit = (file: string) => {
      if (visited.has(file)) return;
      visited.add(file);
      const sf = this.program.getSourceFile(file);
      if (!sf) return;
      for (const st of sf.statements) {
        if (!ts.isImportDeclaration(st) || st.importClause?.isTypeOnly) continue;
        const spec = (st.moduleSpecifier as ts.StringLiteral).text;
        if (!spec.startsWith(".")) continue;
        const target = path.resolve(path.dirname(file), spec);
        visit(target.endsWith(".ts") ? target : `${target}.ts`);
      }
      if (files.has(file)) order.push(file);
    };
    for (const e of entries) visit(path.join(this.genDir, e.source));
    for (const f of [...files].sort()) visit(f);
    return order;
  }

  private classOrder(): ts.ClassDeclaration[] {
    const out: ts.ClassDeclaration[] = [];
    const visit = (c: ts.ClassDeclaration) => {
      if (out.includes(c)) return;
      const b = this.baseOf(c);
      if (b && this.reachedClasses.has(b)) visit(b);
      out.push(c);
    };
    for (const c of [...this.reachedClasses].sort((a, b) => this.where(a).localeCompare(this.where(b)))) visit(c);
    return out;
  }

  // ---------------------------------------------------------------------------
  // Declarations

  private storageOfSymbol(sym: ts.Symbol, node: ts.Node): string {
    const onStack = this.stackArray(sym);
    if (onStack) return onStack;
    const guarded = this.guardedCpp(sym.valueDeclaration);
    if (guarded) return guarded;
    const t = this.checker.getTypeOfSymbolAtLocation(sym, node);
    const d = sym.valueDeclaration;
    // `const memo = a ?? new Map()`: the checker says Map<any, any>; the left operand knows
    if (d && ts.isVariableDeclaration(d) && d.initializer && !d.type) {
      const init = this.skipParens(d.initializer);
      if (ts.isBinaryExpression(init) && (init.operatorToken.kind === ts.SyntaxKind.QuestionQuestionToken || init.operatorToken.kind === ts.SyntaxKind.BarBarToken) && this.quietCpp(this.checker.getTypeOfSymbol(sym), node) === null) {
        return this.orType(init);
      }
      const through = this.classThroughUnknown(init);
      if (through) return this.cpp(this.checker.getTypeAtLocation(through), through);
      // `const out = []`: an evolving array, whose type its last use knows
      if (ts.isArrayLiteralExpression(init) && !init.elements.length && this.quietCpp(this.checker.getTypeOfSymbol(sym), node) === null) {
        const evolved = this.evolvedArray(sym, d);
        if (evolved) return evolved;
      }
    }
    let c = this.cpp(d ?this.checker.getTypeOfSymbol(sym) : t, node);
    if (c === UNDEF) c = "rif::Opt<double>";
    return c;
  }

  /**
   * The parameter a type guard tests, typed `unknown` (`(n: unknown): n is number => typeof n === "number"
   * && ...`): the guard's type, nullable. C++ knows what each call hands it, and one of another type
   * is refused as a conversion. Null for any other parameter.
   */
  private guardedCpp(d: ts.Declaration | undefined): string | null {
    if (!d || !ts.isParameter(d) || !ts.isIdentifier(d.name) || !(this.checker.getTypeAtLocation(d).flags & ts.TypeFlags.Unknown)) return null;
    const guard = d.parent.type;
    if (!guard || !ts.isTypePredicateNode(guard) || !guard.type || !ts.isIdentifier(guard.parameterName) || guard.parameterName.text !== d.name.text) return null;
    return this.nullable(this.cpp(this.checker.getTypeFromTypeNode(guard.type), d));
  }

  private readonly stackArrays = new Map<ts.Symbol, string | null>();

  /**
   * A local array of a few numbers that is only read, one element at a time by a literal index
   * (`const u = [b[0] - a[0], ...]; u[1] * v[2]`, MeshCore.tri): a tuple on the stack, not an array in the
   * arena. Anything else - a write, a use whole, a computed index, an annotation - keeps it an array.
   */
  private stackArray(sym: ts.Symbol): string | null {
    const known = this.stackArrays.get(sym);
    if (known !== undefined) return known;
    this.stackArrays.set(sym, null);
    const d = sym.valueDeclaration;
    if (!d || !ts.isVariableDeclaration(d) || d.type || !d.initializer || !ts.isIdentifier(d.name) || !(ts.getCombinedNodeFlags(d) & ts.NodeFlags.Const)) return null;
    const lit = this.skipParens(d.initializer);
    const scope = ts.findAncestor(d, ts.isFunctionLike);
    if (!scope || !ts.isArrayLiteralExpression(lit) || lit.elements.length < 1 || lit.elements.length > 4) return null;
    const number = (x: ts.Expression) => !ts.isSpreadElement(x) && !ts.isOmittedExpression(x) && !!(this.checker.getTypeAtLocation(x).flags & ts.TypeFlags.NumberLike);
    if (!lit.elements.every(number)) return null;
    let ok = true;
    const visit = (n: ts.Node): void => {
      if (ts.isIdentifier(n) && n !== d.name && n.text === sym.name && (this.checker.getSymbolAtLocation(n) === sym || (ts.isShorthandPropertyAssignment(n.parent) && this.checker.getShorthandAssignmentValueSymbol(n.parent) === sym))) {
        const at = n.parent;
        const index = ts.isElementAccessExpression(at) && at.expression === n && ts.isNumericLiteral(at.argumentExpression) ? Number(at.argumentExpression.text) : NaN;
        if (!(Number.isInteger(index) && index < lit.elements.length) || this.isWritten(at as ts.Expression)) ok = false;
      }
      if (ok) ts.forEachChild(n, visit);
    };
    visit(scope);
    const c = ok ? `rif::Tup<double, ${lit.elements.length}>` : null;
    this.stackArrays.set(sym, c);
    return c;
  }

  /** Whether `e` is the target of an assignment, an increment or a destructuring assignment. */
  private isWritten(e: ts.Expression): boolean {
    let n: ts.Node = e;
    while (ts.isParenthesizedExpression(n.parent) || ts.isNonNullExpression(n.parent)) n = n.parent;
    const p = n.parent;
    if (ts.isBinaryExpression(p) && p.left === n) return p.operatorToken.kind >= ts.SyntaxKind.FirstAssignment && p.operatorToken.kind <= ts.SyntaxKind.LastAssignment;
    if (ts.isPrefixUnaryExpression(p) || ts.isPostfixUnaryExpression(p)) return p.operator === ts.SyntaxKind.PlusPlusToken || p.operator === ts.SyntaxKind.MinusMinusToken;
    // `[u[0], w] = ...`, `for (u[0] of ...)`: refused whether or not the pattern is a target
    return ts.isArrayLiteralExpression(p) && (this.isWritten(p) || ts.isForOfStatement(p.parent)) || (ts.isForOfStatement(p) || ts.isForInStatement(p)) && p.initializer === n || ts.isPropertyAssignment(p) && ts.isObjectLiteralExpression(p.parent) && this.isWritten(p.parent) || ts.isDeleteExpression(p);
  }

  /** The value tuple `[a, b] = ...` binds, from its bindings' own types (plain identifiers only). */
  private patternCpp(p: ts.BindingName): string | null {
    if (!ts.isArrayBindingPattern(p) || !p.elements.length) return null;
    const els: string[] = [];
    for (const el of p.elements) {
      if (ts.isOmittedExpression(el) || el.dotDotDotToken || !ts.isIdentifier(el.name) || el.initializer) return null;
      els.push(this.storageOfSymbol(this.checker.getSymbolAtLocation(el.name)!, el.name));
    }
    return els.every((c) => c === els[0]) ? `rif::Tup<${els[0]}, ${els.length}>` : `rif::HTup<${els.join(", ")}>`;
  }

  private evolvedCache = new Map<ts.Symbol, string | null>();

  private evolvedArray(sym: ts.Symbol, d: ts.VariableDeclaration): string | null {
    if (this.evolvedCache.has(sym)) return this.evolvedCache.get(sym)!;
    this.evolvedCache.set(sym, null);
    let scope: ts.Node = d;
    while (scope.parent && !ts.isBlock(scope) && !ts.isSourceFile(scope)) scope = scope.parent;
    let found: string | null = null;
    const visit = (n: ts.Node): void => {
      const own = ts.isIdentifier(n) && ts.isShorthandPropertyAssignment(n.parent) ? this.checker.getShorthandAssignmentValueSymbol(n.parent) : ts.isIdentifier(n) ? this.checker.getSymbolAtLocation(n) : undefined;
      if (ts.isIdentifier(n) && n !== d.name && n.text === sym.name && own === sym) {
        const t = this.checker.getTypeAtLocation(n);
        if (this.checker.isArrayType(t) && !(this.checker.getTypeArguments(t as ts.TypeReference)[0]!.flags & ts.TypeFlags.Never)) {
          const c = this.quietCpp(t, n);
          if (c !== null) found = c;
        }
      }
      this.eachLive(n, visit);
    };
    visit(scope);
    this.evolvedCache.set(sym, found);
    return found;
  }

  /**
   * A type parameter a primitive constraint pins down (`C extends string`, `K extends keyof T`)
   * is not a template parameter: it is stored as the constraint (rif::Str, double, bool).
   */
  private erasedParam(t: ts.Type): string | null {
    const c = this.checker.getBaseConstraintOfType(t);
    if (!c || c === t || c.flags & (ts.TypeFlags.Unknown | ts.TypeFlags.Any)) return null;
    const parts = c.isUnion() ? c.types : [c];
    const prim = ts.TypeFlags.String | ts.TypeFlags.StringLiteral | ts.TypeFlags.TemplateLiteral | ts.TypeFlags.Number | ts.TypeFlags.NumberLiteral | ts.TypeFlags.Boolean | ts.TypeFlags.BooleanLiteral;
    if (!parts.every((p) => p.flags & prim)) return null;
    const cpp = this.quietCpp(c);
    return cpp === "rif::Str" || cpp === "double" || cpp === "bool" ? cpp : null;
  }

  private templateParams(decl: ts.SignatureDeclaration): ts.TypeParameterDeclaration[] {
    return (decl.typeParameters ?? []).filter((tp) => !this.erasedParam(this.checker.getTypeAtLocation(tp)));
  }

  private typeParamsOf(decl: ts.SignatureDeclaration): string {
    const tps = this.templateParams(decl);
    return tps.length ? `template <${tps.map((tp) => `class T_${tp.name.text}`).join(", ")}>\n` : "";
  }

  private returnCpp(decl: ts.SignatureDeclaration): string {
    const sig = this.checker.getSignatureFromDeclaration(decl)!;
    let r = this.cpp(sig.getReturnType(), decl);
    if (r === UNDEF) r = "void";
    return r;
  }

  private params(decl: ts.SignatureDeclaration, fixed?: string[]): { list: string[]; prologue: string[] } {
    const list: string[] = [];
    const prologue: string[] = [];
    decl.parameters.forEach((p, i) => {
      if (p.dotDotDotToken && fixed) {
        this.fail(p, "rest parameter of a callback");
        return;
      }
      const fx = fixed?.[i];
      if (fx && ts.isIdentifier(p.name) && !p.initializer && !this.boxed.has(this.checker.getSymbolAtLocation(p.name)!)) {
        list.push(`${fx === UNDEF ? "rif::Unit" : fx} ${CppTranspiler.escape(p.name.text)}`);
        return;
      }
      const pt = this.checker.getTypeAtLocation(p);
      const optional = !!(p.questionToken || p.initializer);
      let c = this.guardedCpp(p) ?? this.cpp(pt, p);
      if (c === UNDEF) c = "rif::Opt<double>";
      const pc = optional ? this.nullable(this.nonNull(c)) : c;
      const dflt = optional ? " = {}" : "";
      if (ts.isIdentifier(p.name)) {
        const sym = this.checker.getSymbolAtLocation(p.name)!;
        const name = CppTranspiler.escape(p.name.text);
        const boxed = this.boxed.has(sym);
        if (!p.initializer && !boxed) {
          list.push(`${pc} ${name}${dflt}`);
          return;
        }
        const arg = `${name}_arg`;
        list.push(`${pc} ${arg}${dflt}`);
        const local = this.nonNull(c);
        let init = arg;
        if (p.initializer) {
          this.nullDefault(p);
          const v = this.exprTo(p.initializer, local);
          init = pc.startsWith("rif::Opt<") ? `(${arg}.has ? ${arg}.v : ${v})` : `(rif::isNullish(${arg}) ? ${v} : ${arg})`;
        }
        if (boxed) prologue.push(`auto* ${name} = rif::box<${local}>(${init});`);
        else prologue.push(`${local} ${name} = ${init};`);
      } else {
        const arg = `_p${i}`;
        list.push(`${pc} ${arg}${dflt}`);
        let src = arg;
        if (p.initializer) {
          this.nullDefault(p);
          const v = this.exprTo(p.initializer, this.nonNull(c));
          src = this.tmp("d");
          prologue.push(pc.startsWith("rif::Opt<") ? `${this.nonNull(c)} ${src} = ${arg}.has ? ${arg}.v : ${v};` : `${this.nonNull(c)} ${src} = rif::isNullish(${arg}) ? ${v} : ${arg};`);
        }
        prologue.push(...this.destructure(p.name, src, this.nonNull(c)));
      }
    });
    return { list, prologue };
  }

  private emitFunction(name: string, decl: ts.SignatureDeclaration & { body?: ts.ConciseBody }, _ns: string): { proto: string; def: string } {
    const tp = this.typeParamsOf(decl);
    const ret = this.returnCpp(decl);
    const { list, prologue } = this.params(decl);
    const protoList = list.join(", ");
    const defList = list.map((p) => p.replace(/ = \{\}$/, "")).join(", ");
    const body = this.functionBody(decl.body!, ret, prologue, "");
    return {
      proto: `${tp}${ret} ${name}(${protoList});`,
      def: `${tp}${ret} ${name}(${defList}) ${body}`,
    };
  }

  private functionBody(body: ts.ConciseBody, ret: string, prologue: string[], ind: string): string {
    this.retStack.push(ret);
    let out: string;
    if (ts.isBlock(body)) {
      let inner = body.statements.map((s) => this.stmt(s, `${ind}  `)).join("");
      // an exhaustive switch the checker knows returns: C++ does not, and falling off a value function is undefined there
      const last = body.statements[body.statements.length - 1];
      if (ret !== "void" && !(last && (ts.isReturnStatement(last) || ts.isThrowStatement(last)))) inner += `${ind}  return rif::undef<${ret}>();\n`;
      out = `{\n${prologue.map((l) => `${ind}  ${l}\n`).join("")}${inner}${ind}}`;
    } else {
      const e = ret === "void" ? `${ind}  ${this.exprStatement(body)};\n` : `${ind}  return ${this.exprTo(body, ret)};\n`;
      out = `{\n${prologue.map((l) => `${ind}  ${l}\n`).join("")}${e}${ind}}`;
    }
    this.retStack.pop();
    return out;
  }

  // classes

  private isVirtual(c: ts.ClassDeclaration, name: string): boolean {
    for (const d of this.reachedClasses) {
      if (d === c) continue;
      for (let b = this.baseOf(d); b; b = this.baseOf(b)) {
        if (b !== c) continue;
        if (d.members.some((m) => this.memberName(m) === name && this.reachedMembers.has(m))) return true;
      }
    }
    return false;
  }

  private emitClass(c: ts.ClassDeclaration): { def: string; methods: string[] } {
    const name = this.className(c);
    const base = this.baseOf(c);
    this.classStack.push(c);
    const fields: string[] = [];
    const decls: string[] = [];
    const defs: string[] = [];
    const fieldInits: string[] = [];
    const ctor = c.members.find(ts.isConstructorDeclaration);
    // fields: parameter properties and property declarations that were reached
    if (ctor) {
      for (const p of ctor.parameters) {
        if (!ts.getModifiers(p)?.length || !this.reachedMembers.has(p) || !ts.isIdentifier(p.name)) continue;
        const sym = this.checker.getSymbolAtLocation(p.name)!;
        fields.push(`  ${this.storageOfSymbol(sym, p)} ${CppTranspiler.escape(p.name.text)}{};`);
      }
    }
    for (const m of c.members) {
      if (!ts.isPropertyDeclaration(m) || !this.reachedMembers.has(m) || !ts.isIdentifier(m.name)) continue;
      const sym = this.checker.getSymbolAtLocation(m.name)!;
      let cpp = this.storageOfSymbol(sym, m);
      if (m.questionToken) cpp = this.nullable(cpp);
      const isStatic = ts.getModifiers(m)?.some((x) => x.kind === ts.SyntaxKind.StaticKeyword);
      if (isStatic) {
        this.fail(m, "static field");
        continue;
      }
      fields.push(`  ${cpp} ${CppTranspiler.escape(m.name.text)}{};`);
      if (m.initializer) fieldInits.push(`  this->${CppTranspiler.escape(m.name.text)} = ${this.exprTo(m.initializer, cpp)};`);
    }
    // the constructor as __ctor
    {
      const params = ctor ? this.params(ctor) : { list: [] as string[], prologue: [] as string[] };
      const pprops = ctor
        ? ctor.parameters.filter((p) => ts.getModifiers(p)?.length && ts.isIdentifier(p.name) && this.reachedMembers.has(p)).map((p) => {
            const n = CppTranspiler.escape((p.name as ts.Identifier).text);
            return `  this->${n} = ${n};`;
          })
        : [];
      let body = "";
      this.retStack.push("void");
      if (ctor?.body) {
        const stmts = ctor.body.statements;
        const superIdx = stmts.findIndex((s) => ts.isExpressionStatement(s) && ts.isCallExpression(s.expression) && s.expression.expression.kind === ts.SyntaxKind.SuperKeyword);
        const parts: string[] = [];
        stmts.forEach((s, i) => {
          if (i === superIdx) {
            parts.push(`  ${this.superCall((s as ts.ExpressionStatement).expression as ts.CallExpression)};\n`);
            parts.push(...pprops.map((l) => `${l}\n`), ...fieldInits.map((l) => `${l}\n`));
          } else parts.push(this.stmt(s, "  "));
        });
        body = superIdx < 0 ? [...pprops.map((l) => `${l}\n`), ...fieldInits.map((l) => `${l}\n`), ...parts].join("") : parts.join("");
      } else {
        if (base && this.reachedClasses.has(base)) {
          this.fail(c, "implicit constructor of a derived class");
        }
        body = [...pprops, ...fieldInits].map((l) => `${l}\n`).join("");
      }
      this.retStack.pop();
      decls.push(`  void __ctor(${params.list.join(", ")});`);
      defs.push(`void ${name}::__ctor(${params.list.map((p) => p.replace(/ = \{\}$/, "")).join(", ")}) {\n${params.prologue.map((l) => `  ${l}\n`).join("")}${body}}`);
    }
    for (const m of c.members) {
      if (!this.reachedMembers.has(m)) continue;
      if (ts.isMethodDeclaration(m) || ts.isGetAccessor(m) || ts.isSetAccessor(m)) {
        if (!m.body) continue;
        const mname = this.memberName(m);
        if (!mname) {
          this.fail(m, "computed member name");
          continue;
        }
        const isStatic = ts.getModifiers(m)?.some((x) => x.kind === ts.SyntaxKind.StaticKeyword);
        const cname = ts.isSetAccessor(m) ? `set_${mname}` : CppTranspiler.escape(mname);
        const tp = this.typeParamsOf(m);
        const ret = ts.isSetAccessor(m) ? "void" : this.returnCpp(m);
        const retDecl = ret.includes("@") || ret.startsWith("T_") || ret.startsWith("rif::") || ret === "void" || ret === "double" || ret === "bool" ? ret : ret;
        const { list, prologue } = this.params(m);
        const virt = !isStatic && this.isVirtual(c, mname) ? "virtual " : "";
        decls.push(`  ${tp.replace(/\n$/, " ")}${isStatic ? "static " : virt}${retDecl} ${cname}(${list.join(", ")});`);
        const body = this.functionBody(m.body, ret, prologue, "");
        defs.push(`${tp}${retDecl} ${name}::${cname}(${list.map((p) => p.replace(/ = \{\}$/, "")).join(", ")}) ${body}`);
      }
    }
    this.classStack.pop();
    const baseDecl = base ? (this.reachedClasses.has(base) || this.isSeam(base) ? ` : ${this.className(base)}` : "") : "";
    return {
      def: `struct ${name}${baseDecl} {\n${fields.join("\n")}\n${decls.join("\n")}\n};`,
      methods: defs,
    };
  }

  /** Whether `c` extends the seam's MeshBuilder, directly or through other classes. */
  private extendsSeam(c: ts.ClassDeclaration): boolean {
    for (let b = this.baseOf(c); b; b = this.baseOf(b)) if (this.isSeam(b)) return true;
    return false;
  }

  private superCall(call: ts.CallExpression): string {
    const c = this.classStack[this.classStack.length - 1]!;
    const base = this.baseOf(c);
    if (!base) return this.fail(call, "super without a base").code;
    // the nearest constructor up the chain (MeshBuilder has none of its own: MeshCore's)
    let ctor: ts.ConstructorDeclaration | undefined;
    for (let b: ts.ClassDeclaration | null = base; b && !ctor; b = this.baseOf(b)) ctor = b.members.find(ts.isConstructorDeclaration);
    const args = ctor ? this.argsFor(call, ctor) : [];
    return this.ordered(call.arguments, args, (a) => `${this.className(base)}::__ctor(${a.join(", ")})`, "void").code;
  }

  // ---------------------------------------------------------------------------
  // Statements

  private stmt(s: ts.Statement, ind: string): string {
    if (ts.isVariableStatement(s)) return this.varDecls(s.declarationList, ind);
    if (ts.isExpressionStatement(s)) return `${ind}${this.exprStatement(s.expression)};\n`;
    if (ts.isReturnStatement(s)) {
      const ret = this.retStack[this.retStack.length - 1]!;
      if (!s.expression) return `${ind}return;\n`;
      if (ret === "void") return `${ind}${this.exprStatement(s.expression)};\n${ind}return;\n`;
      return `${ind}return ${this.exprTo(s.expression, ret)};\n`;
    }
    if (ts.isIfStatement(s)) {
      const keep = this.nativeIf(s);
      if (keep !== null) {
        const live = keep ? s.thenStatement : s.elseStatement;
        return live ? `${ind}${this.block(live, ind)}\n` : "";
      }
      let out = `${ind}if (${this.cond(s.expression)}) ${this.block(s.thenStatement, ind)}`;
      if (s.elseStatement) out += ` else ${ts.isIfStatement(s.elseStatement) ? this.stmt(s.elseStatement, ind).trimStart().replace(/\n$/, "") : this.block(s.elseStatement, ind)}`;
      return `${out}\n`;
    }
    if (ts.isBlock(s)) return `${ind}${this.block(s, ind)}\n`;
    if (ts.isForStatement(s)) return this.forStmt(s, ind);
    if (ts.isForOfStatement(s)) return this.forOf(s, ind);
    if (ts.isWhileStatement(s)) return `${ind}while (${this.cond(s.expression)}) ${this.block(s.statement, ind)}\n`;
    if (ts.isDoStatement(s)) return `${ind}do ${this.block(s.statement, ind)} while (${this.cond(s.expression)});\n`;
    if (ts.isBreakStatement(s)) return s.label ? `${ind}${this.fail(s, "labelled break").code};\n` : `${ind}break;\n`;
    if (ts.isContinueStatement(s)) return s.label ? `${ind}${this.fail(s, "labelled continue").code};\n` : `${ind}continue;\n`;
    if (ts.isThrowStatement(s)) return `${ind}${this.throwStmt(s)};\n`;
    if (ts.isTryStatement(s)) return this.tryStmt(s, ind);
    if (ts.isEmptyStatement(s) || ts.isTypeAliasDeclaration(s) || ts.isInterfaceDeclaration(s)) return "";
    if (ts.isFunctionDeclaration(s)) {
      const sym = this.checker.getSymbolAtLocation(s.name!)!;
      this.lambdaLocals.add(sym);
      return `${ind}auto ${CppTranspiler.escape(s.name!.text)} = ${this.lambda(s, ind).code};\n`;
    }
    if (ts.isSwitchStatement(s)) return this.switchStmt(s, ind);
    return `${ind}${this.fail(s, `statement ${ts.SyntaxKind[s.kind]}`).code};\n`;
  }

  private block(s: ts.Statement, ind: string): string {
    if (ts.isBlock(s)) return `{\n${s.statements.map((x) => this.stmt(x, `${ind}  `)).join("")}${ind}}`;
    return `{\n${this.stmt(s, `${ind}  `)}${ind}}`;
  }

  private throwStmt(s: ts.ThrowStatement): string {
    const e = s.expression;
    if (ts.isNewExpression(e) && ts.isIdentifier(e.expression) && e.expression.text === "Error") {
      const msg = e.arguments?.[0] ? this.exprTo(e.arguments[0], "rif::Str") : `rif::Str("")`;
      return `throw rif::Error((${msg}).str())`;
    }
    return this.fail(s, "throw of a non-Error").code;
  }

  private tryStmt(s: ts.TryStatement, ind: string): string {
    let inner = this.block(s.tryBlock, ind);
    if (s.catchClause) {
      const v = s.catchClause.variableDeclaration;
      const name = v && ts.isIdentifier(v.name) ? CppTranspiler.escape(v.name.text) : "_e";
      if (v) this.fail(v, "catch variable");
      inner = `try ${inner} catch (const rif::Error& ${name}) ${this.block(s.catchClause.block, ind)}`;
    }
    if (s.finallyBlock) {
      const fin = this.block(s.finallyBlock, `${ind}  `);
      return `${ind}{\n${ind}  rif::Finally ${this.tmp("fin")}{[&]() ${fin}};\n${ind}  ${inner}\n${ind}}\n`;
    }
    return `${ind}${inner}\n`;
  }

  private switchStmt(s: ts.SwitchStatement, ind: string): string {
    const v = this.tmp("sw");
    const x = this.expr(s.expression);
    const end = this.tmp("swend");
    const labels = s.caseBlock.clauses.map(() => this.tmp("case"));
    const lines: string[] = [`${ind}{\n${ind}  auto ${v} = ${x.code};`];
    s.caseBlock.clauses.forEach((cl, i) => {
      if (ts.isCaseClause(cl)) lines.push(`${ind}  if (${v} == ${this.exprTo(cl.expression, this.nonNull(x.cpp))}) goto ${labels[i]};`);
    });
    const def = s.caseBlock.clauses.findIndex((cl) => ts.isDefaultClause(cl));
    lines.push(`${ind}  goto ${def >= 0 ? labels[def] : end};`);
    s.caseBlock.clauses.forEach((cl, i) => {
      lines.push(`${ind}  ${labels[i]}: {`);
      for (const st of cl.statements) lines.push(this.stmt(st, `${ind}    `).replace(/\n$/, "").replace(/(^|\s)break;$/gm, `$1goto ${end};`));
      lines.push(`${ind}  }`);
    });
    lines.push(`${ind}  ${end}:;\n${ind}}\n`);
    return lines.join("\n");
  }

  private forStmt(s: ts.ForStatement, ind: string): string {
    let init = "";
    let pre = "";
    if (s.initializer) {
      if (ts.isVariableDeclarationList(s.initializer)) {
        const decls = s.initializer.declarations;
        const types = decls.map((d) => this.storageOfSymbol(this.checker.getSymbolAtLocation(d.name)!, d));
        if (decls.every((d) => ts.isIdentifier(d.name)) && new Set(types).size === 1 && !decls.some((d) => this.boxed.has(this.checker.getSymbolAtLocation(d.name)!))) {
          init = `${types[0]} ${decls.map((d) => `${CppTranspiler.escape((d.name as ts.Identifier).text)} = ${d.initializer ? this.exprTo(d.initializer, types[0]!) : `rif::undef<${types[0]}>()`}`).join(", ")}`;
        } else {
          pre = this.varDecls(s.initializer, `${ind}  `);
        }
      } else init = this.exprStatement(s.initializer);
    }
    const cond = s.condition ? this.cond(s.condition) : "";
    const incr = s.incrementor ? this.exprStatement(s.incrementor) : "";
    const loop = `for (${init}; ${cond}; ${incr}) ${this.block(s.statement, pre ? `${ind}  ` : ind)}`;
    return pre ? `${ind}{\n${pre}${ind}  ${loop}\n${ind}}\n` : `${ind}${loop}\n`;
  }

  private forOf(s: ts.ForOfStatement, ind: string): string {
    const init = s.initializer;
    if (!ts.isVariableDeclarationList(init) || init.declarations.length !== 1) return `${ind}${this.fail(s, "for-of target").code};\n`;
    const decl = init.declarations[0]!;
    let src = this.skipParens(s.expression);
    const iterT = this.checker.getTypeAtLocation(src);
    // `a.entries()` of an array or a tuple: index and element
    let entries = false;
    if (ts.isCallExpression(src) && ts.isPropertyAccessExpression(src.expression) && src.expression.name.text === "entries" && !src.arguments.length) {
      const rt = this.checker.getTypeAtLocation(src.expression.expression);
      const nn = this.checker.getNonNullableType(rt);
      if (this.checker.isArrayType(nn) || this.checker.isTupleType(nn)) {
        entries = true;
        src = src.expression.expression;
      } else if (this.libName(nn) === "Map" || this.libName(nn) === "ReadonlyMap") {
        src = src.expression.expression;
      }
    }
    const x = this.narrowed(src);
    let elemCpp = this.iterElement(x.cpp, s.expression);
    if (entries && elemCpp) {
      const inner = elemCpp;
      elemCpp = { storage: `rif::HTup<double, ${inner.storage}>`, loop: inner.loop, read: (a, i) => `rif::HTup<double, ${inner.storage}>::of(double(${i}), ${inner.read(a, i)})` };
    }
    if (!elemCpp) return `${ind}${this.fail(s.expression, `for-of over ${this.checker.typeToString(iterT)}`).code};\n`;
    const a = this.tmp("it");
    const i = this.tmp("i");
    const v = this.tmp("v");
    const bind = ts.isIdentifier(decl.name)
      ? [this.boxed.has(this.checker.getSymbolAtLocation(decl.name)!) ? `auto* ${CppTranspiler.escape(decl.name.text)} = rif::box<${elemCpp.storage}>(${elemCpp.read(a, i)});` : `${elemCpp.storage} ${CppTranspiler.escape(decl.name.text)} = ${elemCpp.read(a, i)};`]
      : [`${elemCpp.storage} ${v} = ${elemCpp.read(a, i)};`, ...this.destructure(decl.name, v, elemCpp.storage)];
    const body = this.block(s.statement, ind);
    const inner = `{\n${bind.map((l) => `${ind}  ${l}\n`).join("")}${ind}  ${body}\n${ind}}`;
    return `${ind}{\n${ind}  auto ${a} = ${x.code};\n${ind}  ${elemCpp.loop(a, i)} ${inner.replace(/\n/g, `\n  `)}\n${ind}}\n`;
  }

  private iterElement(cpp: string, node: ts.Node): { storage: string; loop: (a: string, i: string) => string; read: (a: string, i: string) => string } | null {
    const arr = cpp.match(/^rif::Arr<(.+)>\*$/);
    if (arr) return { storage: arr[1]!, loop: (a, i) => `for (uint32_t ${i} = 0; ${i} < ${a}->n; ${i}++)`, read: (a, i) => `${a}->d[${i}]` };
    const tu = this.tup(cpp);
    if (tu) return { storage: tu.el, loop: (_a, i) => `for (uint32_t ${i} = 0; ${i} < ${tu.n}; ${i}++)`, read: (a, i) => `${a}.d[${i}]` };
    const set = cpp.match(/^rif::Set<(.+)>\*$/);
    if (set) return { storage: set[1]!, loop: (a, i) => `for (uint32_t ${i} = 0; ${i} < ${a}->n; ${i}++) if (${a}->e[${i}].live)`, read: (a, i) => `${a}->e[${i}].key` };
    const map = cpp.match(/^rif::Map<(.+)>\*$/);
    if (map) {
      const [k, v] = this.splitTop(map[1]!);
      const st = `rif::HTup<${k}, ${v}>`;
      return { storage: st, loop: (a, i) => `for (uint32_t ${i} = 0; ${i} < ${a}->n; ${i}++) if (${a}->e[${i}].live)`, read: (a, i) => `${st}::of(${a}->e[${i}].key, ${a}->e[${i}].value)` };
    }
    // a string: its code points, as JavaScript's string iterator (`[...s]` too), not its bytes
    if (cpp === "rif::Str") return { storage: "rif::Str", loop: (a, i) => `for (uint32_t ${i} = 0; ${i} < ${a}.n; ${i} += rif::charLen(${a}, ${i}))`, read: (a, i) => `rif::codePointAt(${a}, ${i})` };
    void node;
    return null;
  }

  private varDecls(list: ts.VariableDeclarationList, ind: string): string {
    let out = "";
    for (const d of list.declarations) {
      if (ts.isIdentifier(d.name)) {
        const sym = this.checker.getSymbolAtLocation(d.name)!;
        const name = CppTranspiler.escape(d.name.text);
        const init = d.initializer ? this.skipParens(d.initializer) : undefined;
        if (init && (ts.isArrowFunction(init) || ts.isFunctionExpression(init)) && list.flags & ts.NodeFlags.Const && !this.boxed.has(sym)) {
          if (this.refersTo(init, sym)) {
            // a recursive local function: an Fn the lambda reads through its box
            const fnT = this.storageOfSymbol(sym, d.name);
            this.boxed.add(sym);
            out += `${ind}auto* ${name} = rif::box<${fnT}>();\n${ind}*${name} = ${this.lambda(init, ind).code};\n`;
            continue;
          }
          this.lambdaLocals.add(sym);
          out += `${ind}auto ${name} = ${this.lambda(init, ind).code};\n`;
          continue;
        }
        const c = this.storageOfSymbol(sym, d.name);
        const v = d.initializer ? this.exprTo(d.initializer, c) : `rif::undef<${c}>()`;
        if (this.boxed.has(sym)) out += `${ind}auto* ${name} = rif::box<${c}>(${v});\n`;
        else out += `${ind}${c} ${name} = ${v};\n`;
      } else {
        if (!d.initializer) {
          this.fail(d, "destructuring without initializer");
          continue;
        }
        const lit = this.skipParens(d.initializer);
        if (ts.isArrayBindingPattern(d.name) && ts.isArrayLiteralExpression(lit) && !lit.elements.some(ts.isSpreadElement) && lit.elements.length >= d.name.elements.length && d.name.elements.every((el) => ts.isOmittedExpression(el) || (!el.dotDotDotToken && ts.isIdentifier(el.name) && !el.initializer))) {
          // `const [a, b] = [x, y]`: every value first (in order), then the bindings
          const temps: string[] = [];
          lit.elements.forEach((x, i) => {
            const el = (d.name as ts.ArrayBindingPattern).elements[i] as ts.BindingElement | ts.OmittedExpression | undefined;
            const t = this.tmp("d");
            temps.push(t);
            if (!el || ts.isOmittedExpression(el)) {
              out += `${ind}${this.exprStatement(x)};\n`;
              return;
            }
            const sym = this.checker.getSymbolAtLocation(el.name)!;
            out += `${ind}auto ${t} = ${this.exprTo(x, this.storageOfSymbol(sym, el.name))};\n`;
          });
          d.name.elements.forEach((el, i) => {
            if (ts.isOmittedExpression(el)) return;
            const sym = this.checker.getSymbolAtLocation(el.name)!;
            const name = CppTranspiler.escape((el.name as ts.Identifier).text);
            const c = this.storageOfSymbol(sym, el.name);
            out += this.boxed.has(sym) ? `${ind}auto* ${name} = rif::box<${c}>(${temps[i]});\n` : `${ind}${c} ${name} = ${temps[i]};\n`;
          });
          continue;
        }
        let x: Out;
        if (ts.isConditionalExpression(lit) && this.quietCpp(this.checker.getTypeAtLocation(lit), lit) === null) {
          // `const [a, b] = c ? f() : [x, y]`: the checker types the literal by the
          // pattern (any); the branch that is not a literal gives the storage
          const branch = [lit.whenTrue, lit.whenFalse].map((b) => this.quietCpp(this.checker.getTypeAtLocation(b), b)).find((c) => c !== null);
          const want = branch ?? this.patternCpp(d.name);
          x = want ? { code: this.exprTo(lit, want), cpp: want } : this.narrowed(d.initializer);
        } else x = this.narrowed(d.initializer);
        const t = this.tmp("d");
        out += `${ind}auto ${t} = ${x.code};\n`;
        for (const l of this.destructure(d.name, t, x.cpp)) out += `${ind}${l}\n`;
      }
    }
    return out;
  }

  private refersTo(n: ts.Node, sym: ts.Symbol): boolean {
    let found = false;
    const visit = (x: ts.Node): void => {
      if (found) return;
      if (ts.isIdentifier(x) && this.checker.getSymbolAtLocation(x) === sym) found = true;
      else this.eachLive(x, visit);
    };
    visit(n);
    return found;
  }

  /**
   * A default (`{ top = side } = mats`, `(x = 1) =>`) for a value that may be null: JavaScript
   * keeps a null and takes the default only for undefined, but C++ keeps one nullish state for
   * both, so the default would replace the null too.
   */
  private nullDefault(d: ts.BindingElement | ts.ParameterDeclaration): void {
    // `= null`: null and undefined both end as null, as in JavaScript
    if (d.initializer && this.skipParens(d.initializer).kind === ts.SyntaxKind.NullKeyword) return;
    let t: ts.Type | undefined;
    if (ts.isParameter(d)) t = d.type ? this.checker.getTypeFromTypeNode(d.type) : undefined;
    else if (ts.isObjectBindingPattern(d.parent)) {
      const key = d.propertyName ?? d.name;
      const name = ts.isIdentifier(key) || ts.isStringLiteral(key) ? key.text : undefined;
      const prop = name !== undefined ? this.checker.getTypeAtLocation(d.parent).getProperty(name) : undefined;
      t = prop ? this.checker.getTypeOfSymbol(prop) : undefined;
    }
    if (!t) return;
    const parts = t.isUnion() ? t.types : [t];
    if (parts.some((x) => x.flags & ts.TypeFlags.Null))
      this.fail(d, "a default for a value that may be null: JavaScript keeps a null and defaults only undefined, C++ cannot tell them apart (test `=== undefined` explicitly)");
  }

  /** Declarations binding a pattern from `src` (a C++ expression of type `srcCpp`). */
  private destructure(pattern: ts.BindingName, src: string, srcCpp: string): string[] {
    const out: string[] = [];
    const bind = (el: ts.BindingElement, read: string, readCpp: string) => {
      if (el.dotDotDotToken) {
        this.fail(el, "rest element");
        return;
      }
      if (!ts.isIdentifier(el.name)) {
        const t = this.tmp("d");
        out.push(`auto ${t} = ${read};`);
        out.push(...this.destructure(el.name, t, readCpp));
        return;
      }
      const sym = this.checker.getSymbolAtLocation(el.name)!;
      const c = this.storageOfSymbol(sym, el.name);
      let v = this.coerce(read, readCpp, c, el);
      if (el.initializer) {
        this.nullDefault(el);
        const dv = this.exprTo(el.initializer, c);
        v = readCpp.startsWith("rif::Opt<") ? `(${read}.has ? ${this.coerce(`${read}.v`, this.nonNull(readCpp), c, el)} : ${dv})` : `(rif::isNullish(${read}) ? ${dv} : ${this.coerce(read, readCpp, c, el)})`;
      }
      const name = CppTranspiler.escape(el.name.text);
      out.push(this.boxed.has(sym) ? `auto* ${name} = rif::box<${c}>(${v});` : `${c} ${name} = ${v};`);
    };
    if (ts.isArrayBindingPattern(pattern)) {
      const m = srcCpp.match(/^rif::Arr<(.+)>\*$/);
      const tu = this.tup(srcCpp);
      const ht = this.htup(srcCpp);
      if (ht) {
        pattern.elements.forEach((el, i) => {
          if (ts.isOmittedExpression(el)) return;
          if (i < ht.length) bind(el, `rif::hget<${i}>(${src})`, ht[i]!);
          else this.fail(el, "element past a mixed tuple's end");
        });
        return out;
      }
      if (!m && !tu) {
        this.fail(pattern, `array pattern over ${srcCpp}`);
        return out;
      }
      pattern.elements.forEach((el, i) => {
        if (ts.isOmittedExpression(el)) return;
        if (tu) bind(el, i < tu.n ? `${src}.d[${i}]` : `rif::undef<${tu.el}>()`, tu.el);
        else if (this.mayBeAbsent(el)) bind(el, `rif::atOpt(${src}, ${i})`, this.nullable(m![1]!));
        else bind(el, `rif::at(${src}, ${i})`, m![1]!);
      });
    } else if (ts.isObjectBindingPattern(pattern)) {
      for (const el of pattern.elements) {
        if (el.dotDotDotToken && ts.isIdentifier(el.name)) {
          // `...rest`: the other fields, as the rest's own struct
          const sym = this.checker.getSymbolAtLocation(el.name)!;
          const c = this.storageOfSymbol(sym, el.name);
          const name = CppTranspiler.escape(el.name.text);
          let v = this.coerce(src, srcCpp, c, el);
          // of a record: a copy without the keys the pattern names (`{ system: _s, ...rest } = params`)
          const rec = c.match(/^rif::Rec<(.+)>\*$/);
          if (rec) {
            const named = pattern.elements.filter((x) => x !== el).map((x) => x.propertyName ?? x.name).filter(ts.isIdentifier).map((k) => `_k != ${this.str(k.text)}`);
            const t = this.tmp("rest");
            v = `[&]() { auto* ${t} = rif::Rec<${rec[1]}>::make(); auto* _from = ${v}; if (_from) _from->each([&](const rif::Str& _k, ${rec[1]}& _v) { if (${named.length ? named.join(" && ") : "true"}) ${t}->set(_k, _v); }); return ${t}; }()`;
          }
          out.push(this.boxed.has(sym) ? `auto* ${name} = rif::box<${c}>(${v});` : `${c} ${name} = ${v};`);
          continue;
        }
        const key = el.propertyName ?? el.name;
        if (!ts.isIdentifier(key)) {
          this.fail(el, "computed binding key");
          continue;
        }
        const f = this.fieldOf(srcCpp, key.text, el, src);
        if (!f) continue;
        bind(el, f.code, f.cpp);
      }
    }
    return out;
  }

  /**
   * `m as unknown as { frame: ... }` of a class instance: the instance itself, so the
   * structural view reads and writes its members live (the C++ class has them all).
   */
  private classThroughUnknown(e: ts.Expression): ts.Expression | null {
    e = this.skipParens(e);
    if (!ts.isAsExpression(e)) return null;
    const mid = this.skipParens(e.expression);
    if (!ts.isAsExpression(mid) || mid.type.kind !== ts.SyntaxKind.UnknownKeyword) return null;
    const src = mid.expression;
    const c = this.quietCpp(this.checker.getTypeAtLocation(src), src);
    return c !== null && /^[A-Za-z_]\w*\*$/.test(c) && this.classDecl(c.slice(0, -1)) ? src : null;
  }

  /** A field read of a struct or class pointer: code and storage type. */
  private fieldOf(objCpp: string, name: string, node: ts.Node, obj = ""): Out | null {
    const sid = this.shapeId(objCpp);
    const read = obj ? `${obj}->` : "";
    if (sid !== null) {
      const f = this.canon(sid).fields.find((x) => x.name === name);
      if (!f) {
        this.fail(node, `no field ${name}`);
        return null;
      }
      return { code: `${read}${f.cname}`, cpp: f.cpp };
    }
    const rec = objCpp.match(/^rif::Rec<(.+)>\*$/);
    if (rec) return { code: `rif::getOr(${obj}, rif::Str(${JSON.stringify(name)}))`, cpp: rec[1]! };
    const cls = /^[A-Za-z_]\w*\*$/.test(objCpp) ? this.classDecl(objCpp.slice(0, -1)) : undefined;
    const prop = cls && this.checker.getPropertyOfType(this.checker.getTypeAtLocation(cls), name);
    if (cls && prop) {
      let c = this.cpp(this.checker.getTypeOfSymbolAtLocation(prop, cls), cls);
      if (c === UNDEF) c = "rif::Opt<double>";
      return { code: `${read}${CppTranspiler.escape(name)}`, cpp: c };
    }
    this.fail(node, `field ${name} of ${objCpp}`);
    return null;
  }

  // ---------------------------------------------------------------------------
  // Expressions

  /**
   * Refuses `x as T` (or `xs as T[]`) where T has a field x's type does not name: the object holds it in
   * JavaScript, but C++ has x as its own struct, and T's field would be null. A literal is made as T.
   */
  private refuseDowncast(e: ts.AsExpression): void {
    const inner = this.skipParens(e.expression);
    if (ts.isObjectLiteralExpression(inner) || ts.isArrayLiteralExpression(inner)) return;
    let from = this.checker.getNonNullableType(this.checker.getTypeAtLocation(inner)), to = this.checker.getNonNullableType(this.checker.getTypeFromTypeNode(e.type));
    while (this.checker.isArrayType(from) && this.checker.isArrayType(to)) [from, to] = [this.typeArgs(from)[0]!, this.typeArgs(to)[0]!];
    if (from === to || from.isUnion() || !this.isPlainObject(from) || !this.isPlainObject(to)) return;
    const a = this.quietCpp(from, e), b = this.quietCpp(to, e);
    if (a === null || b === null || this.shapeId(a) === null || this.shapeId(b) === null || this.sameCpp(a, b)) return;
    const missing = this.checker.getPropertiesOfType(to).filter((q) => !(q.flags & ts.SymbolFlags.Optional) && !this.checker.getPropertyOfType(from, q.name)).map((q) => q.name);
    if (missing.length) this.fail(e, `a downcast to ${this.checker.typeToString(to)}: C++ holds the value as ${this.checker.typeToString(from)}, without ${missing.join(", ")} (look the full object up by a key)`);
  }

  /** `e` without its parentheses, and the live branch where it is a `NATIVE ? a : b`. */
  private skipParens(e: ts.Expression): ts.Expression {
    for (;;) {
      if (ts.isParenthesizedExpression(e) || ts.isSatisfiesExpression(e) || (ts.isAsExpression(e) && ts.isTypeReferenceNode(e.type) && e.type.typeName.getText() === "const")) e = e.expression;
      else if (ts.isConditionalExpression(e) && this.nativeIf(e) !== null) e = this.nativeIf(e) ? e.whenTrue : e.whenFalse;
      else return e;
    }
  }

  /** An expression with its storage narrowed to what the checker knows here (an Opt known set, a Union's member). */
  private narrowed(e: ts.Expression): Out {
    const x = this.expr(e);
    if (x.lambda || !(x.cpp.startsWith("rif::Opt<") || x.cpp.startsWith("rif::Union<"))) return x;
    const n = this.narrowedCpp(e);
    if (n === UNDEF || this.sameCpp(n, x.cpp) || n.startsWith("rif::Union<") || n.startsWith("rif::Opt<")) return x;
    return { code: this.coerce(x.code, x.cpp, n, e), cpp: n };
  }

  /** The C++ type the checker gives an expression here (narrowed). */
  private narrowedCpp(e: ts.Expression): string {
    let c = this.cpp(this.checker.getTypeAtLocation(e), e);
    if (c === UNDEF) c = UNDEF;
    return c;
  }

  exprTo(e: ts.Expression, to: string): string {
    const lit = this.skipParens(e);
    const tuple = ts.isArrayLiteralExpression(lit) ? this.tup(to) : null;
    const asTuple = !!tuple && (lit as ts.ArrayLiteralExpression).elements.length === tuple.n && !(lit as ts.ArrayLiteralExpression).elements.some((x) => ts.isSpreadElement(x) || ts.isOmittedExpression(x));
    if (ts.isArrayLiteralExpression(lit) && (asTuple || /^rif::Arr<.+>\*$/.test(this.nonNull(to)) || this.htup(this.nonNull(to)))) {
      const x = this.arrayLiteral(lit, this.nonNull(to));
      return this.coerce(x.code, x.cpp, to, e);
    }
    const un = ts.isArrayLiteralExpression(lit) ? this.unionParts(this.nonNull(to)) : null;
    if (un && ts.isArrayLiteralExpression(lit)) {
      // `["paint", null]` for `string | [string | null, string | null]`: the union's list member the literal fits
      for (const part of un.filter((p) => /^rif::Arr<.+>\*$/.test(p) || this.htup(p) || this.tup(p))) {
        const n = this.errors.length;
        const x = this.arrayLiteral(lit, part);
        if (this.errors.length > n) {
          this.errors.length = n;
          continue;
        }
        return this.coerce(`${this.nonNull(to)}(${x.code})`, this.nonNull(to), to, e);
      }
    }
    if (ts.isObjectLiteralExpression(lit) && (this.shapeId(this.nonNull(to)) !== null || /^rif::(Rec<.+>|Map<double, .+>)\*$/.test(this.nonNull(to)))) return this.objectLiteral(lit, this.nonNull(to)).code;
    if (ts.isNewExpression(lit) && !lit.typeArguments && !lit.arguments?.length && ts.isIdentifier(lit.expression) && ["Map", "Set", "WeakMap", "WeakSet"].includes(lit.expression.text) && /^rif::(Map|Set)<.+>\*$/.test(this.nonNull(to))) {
      return `${this.nonNull(to).replace(/\*$/, "")}::${this.keptNews.has(lit) ? "makeKept" : "make"}()`;
    }
    if (ts.isNewExpression(lit) && !lit.typeArguments && lit.arguments?.length === 1 && ts.isIdentifier(lit.expression) && lit.expression.text === "Array" && /^rif::Arr<.+>\*$/.test(this.nonNull(to))) {
      return `[&]() { auto* _a = ${this.nonNull(to).replace(/\*$/, "")}::make(); _a->setLength(${this.exprTo(lit.arguments[0]!, "double")}); return _a; }()`;
    }
    if (ts.isBinaryExpression(lit) && to !== "void" && to !== "auto" && to !== UNDEF && (lit.operatorToken.kind === ts.SyntaxKind.QuestionQuestionToken || lit.operatorToken.kind === ts.SyntaxKind.BarBarToken) && this.quietCpp(this.checker.getTypeAtLocation(lit), lit) === null) {
      const x = lit.operatorToken.kind === ts.SyntaxKind.QuestionQuestionToken ? this.nullish(lit, to) : this.logical(lit, to);
      return this.coerce(x.code, x.cpp, to, e);
    }
    if (ts.isConditionalExpression(lit) && to !== "void" && to !== "auto" && to !== UNDEF) {
      return `(${this.cond(lit.condition)} ? ${this.exprTo(lit.whenTrue, to)} : ${this.exprTo(lit.whenFalse, to)})`;
    }
    if (ts.isCallExpression(lit) && this.isIife(lit) && to !== "void" && to !== "auto" && to !== UNDEF) {
      const fn = this.skipParens(lit.expression) as ts.ArrowFunction;
      return `${this.lambda(fn, "", { ret: to }).code}()`;
    }
    const x = this.expr(e);
    if (to === "void") return x.code;
    let code = x.code;
    let from = x.cpp;
    // narrowing: the checker knows an optional read is defined here
    if (from.startsWith("rif::Opt<") || from.startsWith("rif::Union<")) {
      const n = this.narrowedCpp(e);
      if (n !== UNDEF && !this.sameCpp(n, from) && !n.startsWith("rif::Union<") && !n.startsWith("rif::Opt<")) {
        code = this.coerce(code, from, n, e);
        from = n;
      }
    }
    if (x.lambda && to.startsWith("rif::Fn<")) return this.lambdaAs(x, to);
    if (x.lambda && to.startsWith("rif::Union<")) {
      const tu = this.unionParts(to)!;
      const fnPart = tu.find((p) => p.startsWith("rif::Fn<")) ?? tu[1];
      return `${to}(${fnPart.startsWith("rif::Fn<") ? this.lambdaAs({ ...x, code }, fnPart) : `${fnPart}(${code})`})`;
    }
    // a new object goes straight to another shape: nothing else holds it, so its copy needs no memo
    const fs = this.shapeId(from), ts1 = this.shapeId(to);
    if (fs !== null && ts1 !== null && fs !== ts1 && this.makesObject(e)) return `${this.conversion(fs, ts1, true)}(${code})`;
    return this.coerce(code, from, to, e);
  }

  /**
   * Whether `e` calls a function of the generator whose every return is an object literal
   * (CabNose.atSlice): the object is new at each call, and only the caller has it.
   */
  private makesObject(e: ts.Expression): boolean {
    const call = this.skipParens(e);
    if (!ts.isCallExpression(call)) return false;
    let d: ts.Node | undefined = this.checker.getResolvedSignature(call)?.getDeclaration();
    if (!d || !this.inGenerator(d)) return false;
    // a method a subclass may override is not known by its own returns
    if (ts.isMethodDeclaration(d) && !d.modifiers?.some((m) => m.kind === ts.SyntaxKind.PrivateKeyword)) return false;
    if (!ts.isMethodDeclaration(d) && !ts.isFunctionDeclaration(d)) return false;
    if (!d.body || d.asteriskToken) return false;
    let returns = 0, ok = true;
    const visit = (n: ts.Node): void => {
      if (ts.isFunctionLike(n)) return;
      if (ts.isReturnStatement(n)) {
        returns++;
        let x = n.expression && this.skipParens(n.expression);
        while (x && ts.isAsExpression(x)) x = this.skipParens(x.expression);
        if (!x || !ts.isObjectLiteralExpression(x)) ok = false;
      }
      ts.forEachChild(n, visit);
    };
    visit(d.body);
    return ok && returns > 0;
  }

  cond(e: ts.Expression): string {
    const s = this.skipParens(e);
    if (ts.isBinaryExpression(s) && (s.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken || s.operatorToken.kind === ts.SyntaxKind.BarBarToken)) {
      return `(${this.cond(s.left)} ${s.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken ? "&&" : "||"} ${this.cond(s.right)})`;
    }
    if (ts.isPrefixUnaryExpression(s) && s.operator === ts.SyntaxKind.ExclamationToken) return `!${this.parenCond(s.operand)}`;
    const x = this.narrowed(e);
    if (x.cpp === "bool") return x.code;
    if (x.cpp === UNDEF) return "false";
    if (x.lambda) return "true";
    if (this.tup(x.cpp) || this.htup(x.cpp)) return this.tupleTest(e);
    return `rif::truthy(${x.code})`;
  }

  /**
   * A tuple's truthiness: a C++ tuple is a value, never undefined, so a test that
   * guards against a read past an array's end (`const last = a[a.length - 1]; if
   * (last) ...`, typed without the undefined) would always pass. Refused: test the
   * array's length, or type the read `T | undefined`.
   */
  private tupleTest(e: ts.Expression): string {
    return this.fail(e, "a tuple tested for truthiness or nullishness: a C++ tuple is never undefined (test the array's length, or type the read `| undefined`)").code;
  }

  expr(e: ts.Expression): Out {
    switch (e.kind) {
      case ts.SyntaxKind.NumericLiteral:
        return { code: this.num(Number((e as ts.NumericLiteral).text)), cpp: "double" };
      case ts.SyntaxKind.StringLiteral:
      case ts.SyntaxKind.NoSubstitutionTemplateLiteral:
        return { code: this.str((e as ts.StringLiteral).text), cpp: "rif::Str" };
      case ts.SyntaxKind.TrueKeyword:
        return { code: "true", cpp: "bool" };
      case ts.SyntaxKind.FalseKeyword:
        return { code: "false", cpp: "bool" };
      case ts.SyntaxKind.NullKeyword:
        return { code: "{}", cpp: UNDEF };
      case ts.SyntaxKind.ThisKeyword: {
        const cls = this.classStack[this.classStack.length - 1];
        if (!cls) {
          this.fail(e, "`this` outside a class method");
          return { code: "this", cpp: "double" };
        }
        return { code: "this", cpp: `${this.className(cls)}*` };
      }
      case ts.SyntaxKind.Identifier:
        return this.identifier(e as ts.Identifier);
      case ts.SyntaxKind.ParenthesizedExpression: {
        const x = this.expr((e as ts.ParenthesizedExpression).expression);
        return { ...x, code: `(${x.code})` };
      }
      case ts.SyntaxKind.AsExpression:
      case ts.SyntaxKind.TypeAssertionExpression:
      case ts.SyntaxKind.SatisfiesExpression: {
        const inner = (e as ts.AsExpression).expression;
        if (ts.isAsExpression(e) && ts.isTypeReferenceNode(e.type) && e.type.typeName.getText() === "const") return this.expr(inner);
        const through = this.classThroughUnknown(e);
        if (through) return this.expr(through);
        // `x as never` (an argument the checker should not look at): x as it is, converted where it lands
        if (ts.isAsExpression(e) && (e as ts.AsExpression).type.kind === ts.SyntaxKind.NeverKeyword) return this.expr(inner);
        const mid = this.skipParens(inner);
        if (ts.isAsExpression(mid) && mid.type.kind === ts.SyntaxKind.UnknownKeyword) {
          // `x as unknown as T`: from x's own storage
          const to = this.narrowedCpp(e);
          return { code: this.exprTo(mid.expression, to), cpp: to };
        }
        const to = this.narrowedCpp(e);
        this.refuseDowncast(e as ts.AsExpression);
        const x = this.expr(inner);
        if (to === UNDEF) return x;
        // `this as { m: T }` converts the instance to a struct: a copy, so a write through
        // it never reaches the object (write the field itself, not through a cast)
        if (mid.kind === ts.SyntaxKind.ThisKeyword && to !== x.cpp && x.cpp.endsWith("*") && to.endsWith("*") && !this.isBaseClass(to.slice(0, -1), x.cpp.slice(0, -1)))
          return { code: this.fail(e, "`this` cast to a structural type: C++ copies the object, and writes through the copy are lost").code, cpp: to };
        return { code: this.exprTo(inner, to), cpp: to };
      }
      case ts.SyntaxKind.NonNullExpression: {
        const inner = (e as ts.NonNullExpression).expression;
        const x = this.expr(inner);
        return { code: this.coerce(x.code, x.cpp, this.nonNull(x.cpp), e), cpp: this.nonNull(x.cpp) };
      }
      case ts.SyntaxKind.TemplateExpression:
        return this.template(e as ts.TemplateExpression);
      case ts.SyntaxKind.PropertyAccessExpression:
        return this.propertyAccess(e as ts.PropertyAccessExpression);
      case ts.SyntaxKind.ElementAccessExpression:
        return this.elementAccess(e as ts.ElementAccessExpression);
      case ts.SyntaxKind.CallExpression:
        return this.call(e as ts.CallExpression);
      case ts.SyntaxKind.NewExpression:
        return this.newExpr(e as ts.NewExpression);
      case ts.SyntaxKind.ArrowFunction:
      case ts.SyntaxKind.FunctionExpression:
        return this.lambda(e as ts.ArrowFunction, "");
      case ts.SyntaxKind.BinaryExpression:
        return this.binary(e as ts.BinaryExpression);
      case ts.SyntaxKind.PrefixUnaryExpression:
        return this.prefix(e as ts.PrefixUnaryExpression);
      case ts.SyntaxKind.PostfixUnaryExpression: {
        const p = e as ts.PostfixUnaryExpression;
        const lv = this.lvalue(p.operand);
        return { code: `${lv.code}${p.operator === ts.SyntaxKind.PlusPlusToken ? "++" : "--"}`, cpp: "double" };
      }
      case ts.SyntaxKind.ConditionalExpression:
        return this.conditional(e as ts.ConditionalExpression);
      case ts.SyntaxKind.ArrayLiteralExpression:
        return this.arrayLiteral(e as ts.ArrayLiteralExpression);
      case ts.SyntaxKind.ObjectLiteralExpression:
        return this.objectLiteral(e as ts.ObjectLiteralExpression);
      case ts.SyntaxKind.TypeOfExpression:
        return this.fail(e, "typeof outside a comparison");
      case ts.SyntaxKind.RegularExpressionLiteral: {
        const re = this.regex(e);
        return re ? { code: re, cpp: "rif::Regex" } : this.fail(e, "regular expression");
      }
      case ts.SyntaxKind.DeleteExpression: {
        const t = this.skipParens((e as ts.DeleteExpression).expression);
        if (ts.isElementAccessExpression(t) || ts.isPropertyAccessExpression(t)) {
          const o = this.narrowed(t.expression);
          const oc = this.nonNull(o.cpp);
          if (/^rif::(Rec|Map)<.+>\*$/.test(oc)) {
            const k = ts.isElementAccessExpression(t) ? this.exprTo(t.argumentExpression, oc.startsWith("rif::Rec") ? "rif::Str" : this.splitTop(oc.match(/^rif::Map<(.+)>\*$/)![1]!)[0]!) : this.str(t.name.text);
            return { code: `((void)${o.code}->remove(${k}), true)`, cpp: "bool" };
          }
          // an optional field of a struct or class: back to undefined (its readers only test it)
          if (ts.isPropertyAccessExpression(t)) {
            const lv = this.lvalue(t);
            if (lv.cpp.startsWith("rif::Opt<") || lv.cpp.endsWith("*") || lv.cpp === "rif::Str") return { code: `((void)(${lv.code} = rif::undef<${lv.cpp}>()), true)`, cpp: "bool" };
          }
        }
        return this.fail(e, "delete");
      }
      case ts.SyntaxKind.VoidExpression:
        return { code: `[&]() { ${this.exprStatement((e as ts.VoidExpression).expression)}; }()`, cpp: "void" };
      default:
        return this.fail(e, `expression ${ts.SyntaxKind[e.kind]}`);
    }
  }

  private num(v: number): string {
    if (Number.isNaN(v)) return "rif::undefinedOf<double>()";
    if (!Number.isFinite(v)) return v > 0 ? "std::numeric_limits<double>::infinity()" : "(-std::numeric_limits<double>::infinity())";
    const s = String(v);
    return /[.e]/.test(s) ? s : `${s}.0`;
  }

  private str(s: string): string {
    const bytes = Buffer.from(s, "utf8");
    let out = "";
    for (const b of bytes) {
      const ch = String.fromCharCode(b);
      if (b === 0x22) out += '\\"';
      else if (b === 0x5c) out += "\\\\";
      else if (b === 0x0a) out += "\\n";
      else if (b === 0x3f) out += "\\?";
      else if (b >= 0x20 && b < 0x7f) out += ch;
      else out += `\\${b.toString(8).padStart(3, "0")}`;
    }
    return `rif::Str("${out}")`;
  }

  private template(e: ts.TemplateExpression): Out {
    const parts: string[] = [];
    if (e.head.text) parts.push(this.str(e.head.text));
    for (const span of e.templateSpans) {
      const x = this.expr(span.expression);
      const c = this.nonNull(x.cpp);
      parts.push(x.cpp.startsWith("rif::Opt<") ? `rif::toStrOpt(${x.code})` : c === "double" || c === "bool" || c === "rif::Str" ? x.code : this.fail(span.expression, `template value ${x.cpp}`).code);
      if (span.literal.text) parts.push(this.str(span.literal.text));
    }
    return { code: `rif::cat(${parts.join(", ")})`, cpp: "rif::Str" };
  }

  private identifier(id: ts.Identifier): Out {
    const text = id.text;
    if (text === "undefined") return { code: "{}", cpp: UNDEF };
    if (text === "NaN") return { code: "rif::undefinedOf<double>()", cpp: "double" };
    if (text === "Infinity") return { code: "std::numeric_limits<double>::infinity()", cpp: "double" };
    // `{ lo, hi }`: the variable a shorthand property names, not the property
    const sym0 = ts.isShorthandPropertyAssignment(id.parent) && id.parent.name === id ? this.checker.getShorthandAssignmentValueSymbol(id.parent) : this.checker.getSymbolAtLocation(id);
    const sym = this.resolve(sym0);
    if (!sym) return this.fail(id, "unresolved identifier");
    const decl = sym.valueDeclaration ?? sym.declarations?.[0];
    if (!decl) return this.fail(id, "identifier without declaration");
    if (!this.inGenerator(decl)) {
      if (this.isSeam(decl)) return this.fail(id, "seam symbol as a value");
      // `.map(Number)`: a string's number
      if (text === "Number") return { code: "rif::Fn<double(rif::Str)>([](rif::Str s) -> double { return rif::toNumber(s); })", cpp: "rif::Fn<double(rif::Str)>" };
      return this.fail(id, `global ${text}`);
    }
    const unit = this.unitOf(decl);
    if (unit && (ts.isFunctionDeclaration(unit) || ts.isVariableStatement(unit))) {
      const ns = this.moduleNs(decl.getSourceFile().fileName);
      const name = `${ns}::${CppTranspiler.escape(sym.name)}`;
      const fn = ts.isFunctionDeclaration(decl) ? decl : this.functionNode(decl);
      if (fn) {
        // a module function as a value
        // the function as emitted: its own parameters (`const f: Builder = (out, g) => ...` takes two of Builder's four)
        const fnT = this.fnCpp(this.checker.getSignatureFromDeclaration(fn as ts.SignatureDeclaration)!, id);
        if ((fn as ts.SignatureDeclaration).typeParameters?.length) return this.fail(id, "generic function as a value");
        if (this.hasDefaultedParams(fn as ts.SignatureDeclaration)) return { code: `${fnT}([](${this.fnParamsDecl(fnT)}) { return ${name}(${this.fnParamNames(fnT)}); })`, cpp: fnT };
        return { code: `${fnT}(&${name})`, cpp: fnT };
      }
      return { code: name, cpp: this.storageOfSymbol(sym, id) };
    }
    if (ts.isClassDeclaration(decl)) return this.fail(id, "class as a value");
    // a local or a parameter
    const name = this.localName(sym);
    if (this.boxed.has(sym)) return { code: `(*${name})`, cpp: this.storageOfSymbol(sym, id) };
    if (this.lambdaLocals.has(sym)) return { code: name, cpp: this.storageOfSymbol(sym, id), lambda: true };
    return { code: name, cpp: this.storageOfSymbol(sym, id) };
  }

  private hasDefaultedParams(fn: ts.SignatureDeclaration): boolean {
    return fn.parameters.some((p) => p.initializer || p.questionToken);
  }

  /** `rif::Fn<R(A...)>` split into R and the parameter list (R may itself be a function type). */
  private fnSplit(fnT: string): { ret: string; params: string } | null {
    if (!fnT.startsWith("rif::Fn<") || !fnT.endsWith(")>")) return null;
    const body = fnT.slice("rif::Fn<".length, -1);
    let depth = 0;
    for (let i = 0; i < body.length; i++) {
      const ch = body[i];
      if (ch === "(" && depth === 0) return { ret: body.slice(0, i), params: body.slice(i + 1, -1) };
      if (ch === "<" || ch === "(") depth++;
      if (ch === ">" || ch === ")") depth--;
    }
    return null;
  }

  /**
   * A function value as another function type: JavaScript passes a callback more
   * arguments than it takes (`(x) => ...` where `(x, y) => number` is wanted), and
   * the arguments and the result convert as values do. A null function stays null.
   */
  private fnAdapter(code: string, from: string, to: string): string {
    const fs_ = this.fnParts(from), ts_ = this.fnParts(to);
    if (fs_.length > ts_.length || this.fnSame(from, to)) return `${to}(${code})`;
    const fr = this.fnSplit(from)!.ret.trim(), tr = this.fnSplit(to)!.ret.trim();
    const args: string[] = [];
    for (let i = 0; i < fs_.length; i++) {
      const a = this.tryCoerce(`a${i}`, ts_[i]!, fs_[i]!);
      if (a === null) return `${to}(${code})`;
      args.push(a);
    }
    const f = this.tmp("f");
    const call = `${f}(${args.join(", ")})`;
    let body: string;
    if (tr === "void") body = `${call};`;
    else if (fr === "void") body = `${call}; return rif::undef<${tr}>();`; // `() => null` as a function of a nullable result
    else {
      const r = this.tryCoerce(call, fr, tr);
      if (r === null) return `${to}(${code})`;
      body = `return ${r};`;
    }
    const params = ts_.map((p, i) => `${p} a${i}`).join(", ");
    return `[&](${from} ${f}) { return ${f} ? ${to}([${f}](${params}) -> ${tr} { ${body} }) : ${to}(); }(${code})`;
  }

  /** A lambda as a function type, which may pass it more arguments than it declares. */
  private lambdaAs(x: Out, to: string): string {
    if (this.fnSame(x.cpp, to)) return `${to}(${x.code})`;
    return this.fnAdapter(`${x.cpp}(${x.code})`, x.cpp, to);
  }

  /** Whether a function of type `from` serves as `to` as it is (same parameters, a result `to` takes). */
  private fnSame(from: string, to: string): boolean {
    const fs_ = this.fnParts(from), ts_ = this.fnParts(to);
    const fr = this.fnSplit(from)?.ret.trim(), tr = this.fnSplit(to)?.ret.trim();
    if (fr === undefined || tr === undefined) return true;
    return fs_.length === ts_.length && fs_.every((p, i) => this.sameCpp(p, ts_[i]!)) && (this.sameCpp(fr, tr) || tr === "void");
  }

  private fnParts(fnT: string): string[] {
    const m = this.fnSplit(fnT);
    if (!m || !m.params) return [];
    // split on top-level commas
    const out: string[] = [];
    let depth = 0, cur = "";
    for (const ch of m.params) {
      if (ch === "<" || ch === "(") depth++;
      if (ch === ">" || ch === ")") depth--;
      if (ch === "," && depth === 0) {
        out.push(cur.trim());
        cur = "";
      } else cur += ch;
    }
    if (cur.trim()) out.push(cur.trim());
    return out;
  }

  private fnParamsDecl(fnT: string): string {
    return this.fnParts(fnT).map((p, i) => `${p} a${i}`).join(", ");
  }

  private fnParamNames(fnT: string): string {
    return this.fnParts(fnT).map((_, i) => `a${i}`).join(", ");
  }

  private fnReturn(fnT: string): string {
    return this.fnSplit(fnT)?.ret ?? "void";
  }

  // property access

  private propertyAccess(e: ts.PropertyAccessExpression): Out {
    const name = e.name.text;
    const recv = e.expression;
    if (this.isNamespaceRef(recv)) return this.identifier(e.name as ts.Identifier);
    if (ts.isIdentifier(recv) && recv.text === "Math" && this.isGlobalId(recv)) {
      const c = MATH_CONST[name];
      if (c) return { code: c, cpp: "double" };
      const f = MATH_FN[name];
      if (f) {
        const fnT = this.cpp(this.checker.getTypeAtLocation(e), e);
        const n = this.fnParts(fnT).length;
        if (n === 1) return { code: `rif::Fn<double(double)>([](double x) { return ${f}(x); })`, cpp: "rif::Fn<double(double)>" };
        if (n === 2) return { code: `rif::Fn<double(double, double)>([](double x, double y) { return ${f}(x, y); })`, cpp: "rif::Fn<double(double, double)>" };
      }
      return this.fail(e, `Math.${name}`);
    }
    if (ts.isIdentifier(recv) && recv.text === "Number" && this.isGlobalId(recv)) {
      const c: Record<string, string> = { EPSILON: "rif::kEpsilon", MAX_VALUE: "std::numeric_limits<double>::max()", MIN_VALUE: "4.9406564584124654e-324", POSITIVE_INFINITY: "std::numeric_limits<double>::infinity()", NEGATIVE_INFINITY: "(-std::numeric_limits<double>::infinity())", MAX_SAFE_INTEGER: "9007199254740991.0", MIN_SAFE_INTEGER: "(-9007199254740991.0)" };
      if (c[name]) return { code: c[name]!, cpp: "double" };
      const fns: Record<string, string> = { isFinite: "rif::isFinite", isInteger: "rif::isInteger", isNaN: "std::isnan" };
      if (fns[name]) return { code: `rif::Fn<bool(double)>([](double x) -> bool { return ${fns[name]}(x); })`, cpp: "rif::Fn<bool(double)>" };
      return this.fail(e, `Number.${name}`);
    }
    if (e.expression.kind === ts.SyntaxKind.SuperKeyword) return this.fail(e, "super property");
    const o = this.narrowed(recv);
    const objCpp = this.nonNull(o.cpp);
    const outerCpp = objCpp;
    // a link of an optional chain after the `?.` (`a?.b.c`): the chain stops at the first
    // nullish link, so this one is guarded too, though it has no `?.` of its own
    const optional = !!e.questionDotToken || ts.isOptionalChain(e);
    const access = (obj: string, objCpp: string = outerCpp): Out | null => {
      if (/^rif::Arr<.+>\*$/.test(objCpp)) {
        if (name === "length") return { code: `${obj}->length()`, cpp: "double" };
        return null;
      }
      const tu = this.tup(objCpp);
      if (tu) return name === "length" ? { code: this.num(tu.n), cpp: "double" } : null;
      const ht = this.htup(objCpp);
      if (ht) return name === "length" ? { code: this.num(ht.length), cpp: "double" } : null;
      if (objCpp === "rif::Str") return name === "length" ? { code: `${obj}.length()`, cpp: "double" } : null;
      if (/^rif::(Map|Set)<.+>\*$/.test(objCpp)) return name === "size" ? { code: `${obj}->size()`, cpp: "double" } : null;
      const rec = objCpp.match(/^rif::Rec<(.+)>\*$/);
      if (rec) {
        const t = this.checker.getTypeAtLocation(e);
        const nullableRead = this.presenceNode === e || !!(t.isUnion() && t.types.some((x) => this.isUndefinedLike(x)));
        return nullableRead ? { code: `rif::get(${obj}, rif::Str(${JSON.stringify(name)}))`, cpp: this.nullable(rec[1]!) } : { code: `rif::getOr(${obj}, rif::Str(${JSON.stringify(name)}))`, cpp: rec[1]! };
      }
      const sym = this.checker.getSymbolAtLocation(e.name);
      const decl = sym?.declarations?.[0];
      if (decl && (ts.isGetAccessor(decl) || (sym!.flags & ts.SymbolFlags.GetAccessor))) {
        const g = sym!.declarations!.find(ts.isGetAccessor)!;
        return { code: `${obj}->${CppTranspiler.escape(name)}()`, cpp: this.returnCpp(g) };
      }
      if (decl && ts.isMethodDeclaration(decl)) return null;
      if (objCpp.endsWith("*") && !objCpp.startsWith("rif::") && !objCpp.startsWith("@S")) {
        // a class instance read through a structural type (`m as unknown as Inside`): the class's own field
        if (!decl || !ts.isClassLike(decl.parent)) return this.fieldOf(objCpp, name, e, obj);
        // a class field
        const c = this.storageOfSymbol(sym!, e);
        return { code: `${obj}->${CppTranspiler.escape(name)}`, cpp: decl && ts.isPropertyDeclaration(decl) && decl.questionToken ? this.nullable(c) : c };
      }
      const f = this.fieldOf(objCpp, name, e, obj);
      return f;
    };
    const viaUnion = this.throughUnion(e, o, objCpp, optional, access);
    if (viaUnion) return viaUnion;
    if (optional || (o.cpp !== objCpp)) {
      if (!optional) {
        // a narrowed read through an optional value: the checker knows it is there
        const r = access(o.code);
        return r ?? this.fail(e, `property ${name} of ${objCpp}`);
      }
      const t = this.tmp("o");
      const r = access(t);
      if (!r) return this.fail(e, `property ${name} of ${objCpp}`);
      const rc = this.nullable(this.nonNull(r.cpp));
      return { code: `[&]() -> ${rc} { auto ${t} = ${o.code}; if (rif::isNullish(${t})) return {}; return ${this.coerce(r.code, r.cpp, rc, e)}; }()`, cpp: rc };
    }
    if (objCpp === UNDEF) return this.fail(e, "property of undefined");
    const r = access(o.code);
    return r ?? this.fail(e, `property ${name} of ${objCpp}`);
  }

  /** A read through a two-member union: each member's read, by its tag, as the checker types the result. */
  private throughUnion(e: ts.Expression, o: Out, objCpp: string, optional: boolean, read: (obj: string, cpp: string) => Out | null): Out | null {
    const up = this.unionParts(objCpp);
    if (!up) return null;
    let rc = this.cpp(this.checker.getTypeAtLocation(e), e);
    if (rc === UNDEF) rc = "rif::Opt<double>";
    const t = this.tmp("u");
    const ra = read(`${t}.a`, up[0]);
    const rb = read(`${t}.b`, up[1]);
    if (!ra && !rb) return null;
    const arm = (r: Out | null) => (r ? this.coerce(r.code, r.cpp, rc, e) : `rif::undef<${rc}>()`);
    const none = optional ? `if (rif::isNullish(${t})) return rif::undef<${rc}>(); ` : "";
    return { code: `[&]() -> ${rc} { auto ${t} = ${o.code}; ${none}return ${t}.isA() ? ${arm(ra)} : ${arm(rb)}; }()`, cpp: rc };
  }

  private isGlobalId(id: ts.Identifier): boolean {
    const sym = this.checker.getSymbolAtLocation(id);
    const d = sym?.declarations?.[0];
    return !d || !this.inGenerator(d);
  }

  /** The names a key of string literal type can take (`c: "cx" | "cy"`), or null. */
  private keyNames(idx: ts.Expression): string[] | null {
    const t = this.checker.getTypeAtLocation(idx);
    const parts = t.isUnion() ? t.types : [t];
    if (!parts.every((x) => x.isStringLiteral())) return null;
    return parts.map((x) => (x as ts.StringLiteralType).value);
  }

  private elementAccess(e: ts.ElementAccessExpression): Out {
    const o = this.narrowed(e.expression);
    const objCpp = this.nonNull(o.cpp);
    const idx = e.argumentExpression;
    const t = this.checker.getTypeAtLocation(e);
    const nullableRead = this.presenceNode === e || !!(t.isUnion() && t.types.some((x) => this.isUndefinedLike(x)));
    // a link of an optional chain after the `?.` (`a?.b.c`): the chain stops at the first
    // nullish link, so this one is guarded too, though it has no `?.` of its own
    const optional = !!e.questionDotToken || ts.isOptionalChain(e);
    if (e.questionDotToken && (this.tup(o.cpp) || this.htup(o.cpp))) return { code: this.tupleTest(e.expression), cpp: "double" };
    const outerCpp = objCpp;
    const read = (obj: string, objCpp: string = outerCpp): Out | null => {
      const ht = this.htup(objCpp);
      if (ht) {
        const lit = ts.isNumericLiteral(idx) ? Number(idx.text) : null;
        if (lit !== null && Number.isInteger(lit) && lit < ht.length) return { code: `rif::hget<${lit}>(${obj})`, cpp: ht[lit]! };
        return null;
      }
      const tu = this.tup(objCpp);
      if (tu) {
        const lit = ts.isNumericLiteral(idx) ? Number(idx.text) : null;
        if (lit !== null && Number.isInteger(lit) && lit < tu.n) return { code: `${obj}.d[${lit}]`, cpp: tu.el };
        return { code: `rif::at(${obj}, ${this.exprTo(idx, "double")})`, cpp: tu.el };
      }
      const arr = objCpp.match(/^rif::Arr<(.+)>\*$/);
      if (arr) {
        const el = arr[1]!;
        const recvT = this.checker.getTypeAtLocation(e.expression);
        const tuple = this.checker.isTupleType(this.checker.getNonNullableType(recvT));
        const lit = ts.isNumericLiteral(idx) ? Number(idx.text) : null;
        if (tuple && lit !== null && lit < this.typeArgs(this.checker.getNonNullableType(recvT)).length) return { code: `${obj}->d[${lit}]`, cpp: el };
        const i = this.exprTo(idx, "double");
        if (nullableRead) return { code: `rif::atOpt(${obj}, ${i})`, cpp: this.nullable(el) };
        return { code: `rif::at(${obj}, ${i})`, cpp: el };
      }
      const rec = objCpp.match(/^rif::Rec<(.+)>\*$/);
      if (rec) {
        const k = this.exprTo(idx, "rif::Str");
        if (nullableRead) return { code: `rif::get(${obj}, ${k})`, cpp: this.nullable(rec[1]!) };
        return { code: `rif::getOr(${obj}, ${k})`, cpp: rec[1]! };
      }
      const map = objCpp.match(/^rif::Map<(.+)>\*$/);
      if (map) {
        const [k, v] = this.splitTop(map[1]!);
        if (nullableRead) return { code: `rif::get(${obj}, ${this.exprTo(idx, k!)})`, cpp: this.nullable(v!) };
        return { code: `rif::getOr(${obj}, ${this.exprTo(idx, k!)})`, cpp: v! };
      }
      if (objCpp === "rif::Str") return { code: `rif::charAt(${obj}, ${this.exprTo(idx, "double")})`, cpp: "rif::Str" };
      // a struct read by a computed key: the field of that name
      const sid = this.shapeId(objCpp);
      if (sid !== null) {
        let rc = this.cpp(t, e);
        if (rc === UNDEF) rc = "rif::Opt<double>";
        const names = this.keyNames(idx);
        const fields = this.canon(sid).fields.filter((f) => !names || names.includes(f.name));
        const k = this.tmp("k");
        const cases = fields.map((f) => `if (${k} == ${this.str(f.name)}) return ${this.coerce(`${obj}->${f.cname}`, f.cpp, rc, e)};`);
        return { code: `[&](rif::Str ${k}) -> ${rc} { ${cases.join(" ")} return rif::undef<${rc}>(); }(${this.exprTo(idx, "rif::Str")})`, cpp: rc };
      }
      return null;
    };
    const viaUnion = this.throughUnion(e, o, objCpp, optional, read);
    if (viaUnion) return viaUnion;
    if (optional) {
      const tt = this.tmp("o");
      // `length?.[0]` of an optional tuple: its value once it is there
      const r = read(o.cpp.startsWith("rif::Opt<") ? `${tt}.v` : tt);
      if (!r) return this.fail(e, `element of ${objCpp}`);
      const rc = this.nullable(this.nonNull(r.cpp));
      return { code: `[&]() -> ${rc} { auto ${tt} = ${o.code}; if (rif::isNullish(${tt})) return {}; return ${this.coerce(r.code, r.cpp, rc, e)}; }()`, cpp: rc };
    }
    return read(o.code) ?? this.fail(e, `element of ${objCpp}`);
  }

  /** An assignable expression: code that names the place. */
  private lvalue(e: ts.Expression): Out {
    e = this.skipParens(e);
    while (ts.isNonNullExpression(e)) e = this.skipParens(e.expression);
    if (ts.isIdentifier(e)) {
      const x = this.identifier(e);
      return x;
    }
    if (ts.isPropertyAccessExpression(e)) {
      const o = this.expr(e.expression);
      const objCpp = this.nonNull(o.cpp);
      const name = e.name.text;
      const rec = objCpp.match(/^rif::Rec<(.+)>\*$/);
      if (rec) return { code: `rif::refRec(${o.code}, rif::Str(${JSON.stringify(name)}))`, cpp: rec[1]! };
      const sid = this.shapeId(objCpp);
      if (sid !== null) {
        const f = this.canon(sid).fields.find((x) => x.name === name);
        if (!f) return this.fail(e, `no field ${name}`);
        return { code: `${o.code}->${f.cname}`, cpp: f.cpp };
      }
      const sym = this.checker.getSymbolAtLocation(e.name);
      if (sym && sym.flags & ts.SymbolFlags.SetAccessor) return { code: `@setter:${o.code}->set_${name}`, cpp: this.storageOfSymbol(sym, e) };
      const decl = sym?.declarations?.[0];
      const c = this.storageOfSymbol(sym!, e);
      return { code: `${o.code}->${CppTranspiler.escape(name)}`, cpp: decl && ts.isPropertyDeclaration(decl) && decl.questionToken ? this.nullable(c) : c };
    }
    if (ts.isElementAccessExpression(e)) {
      const o = this.expr(e.expression);
      const objCpp = this.nonNull(o.cpp);
      const arr = objCpp.match(/^rif::Arr<(.+)>\*$/);
      if (arr) return { code: `rif::ref(${o.code}, ${this.exprTo(e.argumentExpression, "double")})`, cpp: arr[1]! };
      const ht = this.htup(objCpp);
      if (ht) {
        const lit = ts.isNumericLiteral(e.argumentExpression) ? Number(e.argumentExpression.text) : null;
        if (lit !== null && Number.isInteger(lit) && lit < ht.length) return { code: `rif::hget<${lit}>(${o.code})`, cpp: ht[lit]! };
        return this.fail(e, "computed element of a mixed tuple as a target");
      }
      const tu = this.tup(objCpp);
      if (tu) {
        const lit = ts.isNumericLiteral(e.argumentExpression) ? Number(e.argumentExpression.text) : null;
        if (lit !== null && Number.isInteger(lit) && lit < tu.n) return { code: `${o.code}.d[${lit}]`, cpp: tu.el };
        return { code: `rif::ref(${o.code}, ${this.exprTo(e.argumentExpression, "double")})`, cpp: tu.el };
      }
      const rec = objCpp.match(/^rif::Rec<(.+)>\*$/);
      if (rec) return { code: `rif::refRec(${o.code}, ${this.exprTo(e.argumentExpression, "rif::Str")})`, cpp: rec[1]! };
      const map = objCpp.match(/^rif::Map<(.+)>\*$/);
      if (map) {
        const [k, v] = this.splitTop(map[1]!);
        return { code: `rif::refMap(${o.code}, ${this.exprTo(e.argumentExpression, k!)})`, cpp: v! };
      }
      const sid = this.shapeId(objCpp);
      if (sid !== null) {
        const names = this.keyNames(e.argumentExpression);
        const fields = this.canon(sid).fields.filter((f) => !names || names.includes(f.name));
        const want = this.cpp(this.checker.getTypeAtLocation(e), e);
        if (fields.length && fields.every((f) => this.sameCpp(f.cpp, fields[0]!.cpp))) {
          const k = this.tmp("k");
          const t = this.tmp("o");
          const fc = fields[0]!.cpp;
          void want;
          return { code: `(*[&](auto* ${t}, rif::Str ${k}) -> ${fc}* { ${fields.map((f) => `if (${k} == ${this.str(f.name)}) return &${t}->${f.cname};`).join(" ")} throw rif::Error("no such field"); }(${o.code}, ${this.exprTo(e.argumentExpression, "rif::Str")}))`, cpp: fc };
        }
      }
      return this.fail(e, `element of ${objCpp} as a target`);
    }
    return this.fail(e, "assignment target");
  }

  private assign(target: ts.Expression, value: ts.Expression): Out {
    target = this.skipParens(target);
    if (ts.isElementAccessExpression(target)) {
      const o = this.expr(target.expression);
      const objCpp = this.nonNull(o.cpp);
      const arr = objCpp.match(/^rif::Arr<(.+)>\*$/);
      if (arr) return { code: `rif::setAt(${o.code}, ${this.exprTo(target.argumentExpression, "double")}, ${this.exprTo(value, arr[1]!)})`, cpp: arr[1]! };
      const rec = objCpp.match(/^rif::Rec<(.+)>\*$/);
      if (rec) return { code: `${o.code}->set(${this.exprTo(target.argumentExpression, "rif::Str")}, ${this.exprTo(value, rec[1]!)})`, cpp: rec[1]! };
    }
    if (ts.isPropertyAccessExpression(target)) {
      const o = this.expr(target.expression);
      const rec = this.nonNull(o.cpp).match(/^rif::Rec<(.+)>\*$/);
      if (rec) return { code: `${o.code}->set(rif::Str(${JSON.stringify(target.name.text)}), ${this.exprTo(value, rec[1]!)})`, cpp: rec[1]! };
      // `a.length = n`: the array cut to n elements, or grown with undefined
      if (target.name.text === "length" && /^rif::Arr<.+>\*$/.test(this.nonNull(o.cpp))) {
        const copied = this.writeIntoCopy(target.expression, this.nonNull(o.cpp), "a length write", target);
        return copied ?? { code: `rif::setLen(${o.code}, ${this.exprTo(value, "double")})`, cpp: "double" };
      }
    }
    const lv = this.lvalue(target);
    if (lv.code.startsWith("@setter:")) return { code: `${lv.code.slice(8)}(${this.exprTo(value, lv.cpp)})`, cpp: "void" };
    if (lv.lambda) return this.fail(target, "assignment to a local function");
    return { code: `${lv.code} = ${this.exprTo(value, lv.cpp)}`, cpp: lv.cpp };
  }

  // calls

  private isIife(e: ts.CallExpression): boolean {
    const f = this.skipParens(e.expression);
    return (ts.isArrowFunction(f) || ts.isFunctionExpression(f)) && !e.arguments.length && !f.parameters.length;
  }

  private call(e: ts.CallExpression): Out {
    const callee = this.skipParens(e.expression);
    if (this.isIife(e)) {
      const to = this.targetCpp(e);
      const l = this.lambda(callee as ts.ArrowFunction, "", { ret: to === UNDEF ? undefined : to });
      return { code: `${l.code}()`, cpp: this.fnReturn(`rif::Fn<${to}()>`) === to ? to : this.fnReturn(l.cpp) };
    }
    if (callee.kind === ts.SyntaxKind.SuperKeyword) return { code: this.superCall(e), cpp: "void" };
    if (ts.isPropertyAccessExpression(callee) && this.isNamespaceRef(callee.expression)) return this.identifierCall(callee.name as ts.Identifier, e);
    if (ts.isPropertyAccessExpression(callee)) {
      const recv = callee.expression;
      const name = callee.name.text;
      if (ts.isIdentifier(recv) && this.isGlobalId(recv)) {
        const g = this.globalCall(recv.text, name, e);
        if (g) return g;
      }
      if (recv.kind === ts.SyntaxKind.SuperKeyword) {
        const c = this.classStack[this.classStack.length - 1]!;
        const base = this.baseOf(c)!;
        const sig = this.checker.getResolvedSignature(e)!;
        const decl = sig.getDeclaration() as ts.SignatureDeclaration;
        return this.ordered(e.arguments, this.argsFor(e, decl), (a) => `${this.className(base)}::${CppTranspiler.escape(name)}(${a.join(", ")})`, this.callResult(e));
      }
      const o = this.narrowed(recv);
      const objCpp = this.nonNull(o.cpp);
      const optional = !!callee.questionDotToken || ts.isOptionalChain(callee);
      const dispatch = (obj: string): Out | null => {
        if (/^rif::Arr<.+>\*$/.test(objCpp)) return this.arrayCall(obj, objCpp, name, e);
        const tu = this.tup(objCpp);
        if (tu) {
          if (["push", "pop", "shift", "splice", "sort", "reverse", "fill"].includes(name)) return this.fail(e, `tuple method ${name} (it changes the tuple)`);
          if (name === "map" && e.arguments.length === 1) {
            const rel = this.cpp(this.checker.getTypeAtLocation(e), e).match(/^rif::Arr<(.+)>\*$/)?.[1];
            const fnNode = this.skipParens(e.arguments[0]!);
            if (rel && (ts.isArrowFunction(fnNode) || ts.isFunctionExpression(fnNode))) {
              return { code: `rif::mapTup<${rel}>(${obj}, ${this.lambda(fnNode, "", { fixedParams: [tu.el, "double"], ret: rel }).code})`, cpp: `rif::Tup<${rel}, ${tu.n}>` };
            }
          }
          return this.arrayCall(`rif::toArr(${obj})`, `rif::Arr<${tu.el}>*`, name, e);
        }
        const hh = this.htup(objCpp);
        if (hh && (name === "forEach" || name === "map") && e.arguments.length === 1) {
          // a callback over a mixed tuple: one call per element, the element converted to the parameter's type
          const fnNode = this.skipParens(e.arguments[0]!);
          if (!ts.isArrowFunction(fnNode) && !ts.isFunctionExpression(fnNode)) return this.fail(e, `${name} of a mixed tuple with a function value`);
          const p0 = fnNode.parameters[0];
          const pc = p0 ? this.paramCpp(p0) : "rif::Unit";
          const rel = name === "map" ? this.cpp(this.checker.getTypeAtLocation(e), e).match(/^rif::Arr<(.+)>\*$/)?.[1] : "void";
          if (!rel) return this.fail(e, "map of a mixed tuple");
          const lam = this.lambda(fnNode, "", { fixedParams: [pc, "double"], ret: rel });
          const t = this.tmp("ht");
          const calls = hh.map((c, i) => `rif::callback(_f, ${p0 ? `rif::lv(${this.coerce(`rif::hget<${i}>(${t})`, c, pc, e)})` : "rif::lv(rif::Unit{})"}, ${i}u)`);
          if (name === "forEach") return { code: `[&]() { auto ${t} = ${obj}; auto _f = ${lam.code}; ${calls.map((c) => `${c};`).join(" ")} }()`, cpp: "void" };
          return { code: `[&]() { auto ${t} = ${obj}; auto _f = ${lam.code}; return rif::Arr<${rel}>::of({${calls.map((c) => `${rel}(${c})`).join(", ")}}); }()`, cpp: `rif::Arr<${rel}>*` };
        }
        if (objCpp === "rif::Str") return this.stringCall(obj, name, e);
        if (objCpp === "rif::Regex") {
          if (name === "test") return { code: `rif::reTest(${obj}, ${this.exprTo(e.arguments[0]!, "rif::Str")})`, cpp: "bool" };
          if (name === "exec") return { code: `rif::reMatch(${obj}, ${this.exprTo(e.arguments[0]!, "rif::Str")})`, cpp: this.cpp(this.checker.getTypeAtLocation(e), e) };
          return this.fail(e, `RegExp method ${name}`);
        }
        if (/^rif::(Map|Set|Rec)<.+>\*$/.test(objCpp)) return this.tableCall(obj, objCpp, name, e);
        if (objCpp === "double") {
          if (name === "toFixed") return { code: `rif::toFixed(${obj}, ${e.arguments[0] ? this.exprTo(e.arguments[0], "double") : "0.0"})`, cpp: "rif::Str" };
          if (name === "toString") return { code: e.arguments[0] ? `rif::toStrRadix(${obj}, ${this.exprTo(e.arguments[0], "double")})` : `rif::toStr(${obj})`, cpp: "rif::Str" };
          return this.fail(e, `number method ${name}`);
        }
        const sym = this.checker.getSymbolAtLocation(callee.name);
        const decl = sym?.declarations?.[0];
        if (decl && ts.isMethodDeclaration(decl)) {
          const sig = this.checker.getResolvedSignature(e)!;
          const sdecl = sig.getDeclaration() as ts.SignatureDeclaration;
          if (!this.inGenerator(sdecl) && !this.isSeam(sdecl)) return this.fail(e, `library method ${name}`);
          const targs = this.typeArgsOf(e, sdecl);
          const args = this.argsFor(e, sdecl);
          return this.ordered(e.arguments, args, (a) => `${obj}->${CppTranspiler.escape(name)}${targs}(${a.join(", ")})`, this.callResult(e));
        }
        return null;
      };
      if (optional) {
        const t = this.tmp("o");
        let r = dispatch(t);
        if (!r) {
          // `ctx.reuse?.note(key)`: a function-valued field of the optional struct
          const f = this.fieldOf(objCpp, name, e, t);
          if (f) r = this.callValue(f, e);
        }
        if (!r) return this.fail(e, "optional call of a function-valued field");
        if (r.cpp === "void") return { code: `[&]() { auto ${t} = ${o.code}; if (!rif::isNullish(${t})) ${r.code}; }()`, cpp: "void" };
        const rc = this.nullable(this.nonNull(r.cpp));
        return { code: `[&]() -> ${rc} { auto ${t} = ${o.code}; if (rif::isNullish(${t})) return {}; return ${this.coerce(r.code, r.cpp, rc, e)}; }()`, cpp: rc };
      }
      const r = dispatch(o.code);
      if (r) return r;
      // a function-valued field
      return this.callValue(this.narrowed(callee), e);
    }
    if (ts.isIdentifier(callee)) return this.identifierCall(callee, e);
    return this.callValue(this.narrowed(callee), e);
  }

  /** `import * as railType from "./sets/railType.ts"`: the module, whose members are its namespace's names. */
  private isNamespaceRef(x: ts.Expression): x is ts.Identifier {
    if (!ts.isIdentifier(x)) return false;
    const sym = this.resolve(this.checker.getSymbolAtLocation(x));
    return !!sym?.declarations?.some((d) => ts.isSourceFile(d));
  }

  /** A call of a function named by an identifier (or a namespace import's member). */
  private identifierCall(callee: ts.Identifier, e: ts.CallExpression): Out {
    const sym = this.resolve(this.checker.getSymbolAtLocation(callee));
    const decl = sym?.valueDeclaration ?? sym?.declarations?.[0];
    if (!decl || !this.inGenerator(decl)) {
      const g = this.globalFunction(callee.text, e);
      if (g) return g;
      return this.fail(e, `global function ${callee.text}`);
    }
    const unit = this.unitOf(decl);
    const fn = ts.isFunctionDeclaration(decl) ? decl : this.functionNode(decl);
    if (unit && fn) {
      const ns = this.moduleNs(decl.getSourceFile().fileName);
      const targs = this.typeArgsOf(e, fn as ts.SignatureDeclaration);
      const args = this.argsFor(e, fn as ts.SignatureDeclaration);
      return this.ordered(e.arguments, args, (a) => `${ns}::${CppTranspiler.escape(sym!.name)}${targs}(${a.join(", ")})`, this.callResult(e));
    }
    return this.callValue(this.narrowed(callee), e);
  }

  /** A call through a function value (a lambda or an Fn). */
  private callValue(f: Out, e: ts.CallExpression): Out {
    const fnT = this.nonNull(f.cpp);
    if (!fnT.startsWith("rif::Fn<")) return this.fail(e, `call of ${f.cpp}`);
    const params = this.fnParts(fnT);
    const args: string[] = [];
    const pre: string[] = [];
    // a function value with a rest parameter (`const line = (w, ...xy) => ...`): its array packed here
    const sigDecl = this.checker.getResolvedSignature(e)?.getDeclaration();
    const restAt = sigDecl && ts.isFunctionLike(sigDecl) ? sigDecl.parameters.findIndex((p) => p.dotDotDotToken) : -1;
    const restEl = restAt >= 0 && restAt === params.length - 1 ? params[restAt]!.match(/^rif::Arr<(.+)>\*$/)?.[1] : undefined;
    for (const a of restEl ? e.arguments.slice(0, restAt) : e.arguments) {
      if (ts.isSpreadElement(a)) {
        const sx = this.narrowed(a.expression);
        const st = this.tup(sx.cpp), sh = this.htup(sx.cpp);
        if (!st && !sh) {
          args.push(this.fail(a, "spread into a function value").code);
          continue;
        }
        const t = this.tmp("sp");
        pre.push(`auto ${t} = ${sx.code};`);
        const n = st ? st.n : sh!.length;
        for (let k = 0; k < n; k++) args.push(this.coerce(st ? `${t}.d[${k}]` : `rif::hget<${k}>(${t})`, st ? st.el : sh![k]!, params[args.length] ?? "auto", a));
        continue;
      }
      args.push(this.exprTo(a, params[args.length] ?? "auto"));
    }
    if (restEl) {
      while (args.length < restAt) args.push(`rif::undef<${params[args.length]}>()`);
      args.push(this.listOf(e.arguments.slice(restAt), restEl));
    }
    for (let i = args.length; i < params.length; i++) args.push(`rif::undef<${params[i]}>()`);
    if (pre.length) this.pendingPre = pre;
    const ret = this.fnReturn(fnT);
    if (e.questionDotToken || (f.cpp !== fnT)) {
      const t = this.tmp("f");
      const rc = ret === "void" ? "void" : this.nullable(ret);
      if (ret === "void") return { code: `[&]() { auto ${t} = ${f.code}; if (${t}) ${t}(${args.join(", ")}); }()`, cpp: "void" };
      return { code: `[&]() -> ${rc} { auto ${t} = ${f.code}; if (!${t}) return {}; return ${this.coerce(`${t}(${args.join(", ")})`, ret, rc, e)}; }()`, cpp: rc };
    }
    return this.ordered(e.arguments, args, (a) => `${f.code}(${a.join(", ")})`, ret);
  }

  /** Arguments taken into temporaries in order when two of them have effects (C++ leaves the order open). */
  private ordered(nodes: readonly ts.Expression[], args: string[], make: (args: string[]) => string, cpp: string): Out {
    const pre = this.pendingPre;
    this.pendingPre = [];
    if (pre.length) return { code: `[&]() -> decltype(auto) { ${pre.join(" ")} return ${make(args)}; }()`, cpp };
    const effects = nodes.filter((n) => this.effectful(n)).length;
    if (effects < 2 || args.length < 2) return { code: make(args), cpp };
    const temps = args.map(() => this.tmp("a"));
    const decls = args.map((a, i) => `auto ${temps[i]} = ${a};`).join(" ");
    return { code: `[&]() -> decltype(auto) { ${decls} return ${make(temps)}; }()`, cpp };
  }

  /** What a call returns, as stored: the declared return type with generics instantiated. */
  private callResult(e: ts.CallExpression): string {
    const sig = this.checker.getResolvedSignature(e);
    const decl = sig?.getDeclaration();
    if (decl && ts.isFunctionLike(decl) && (this.inGenerator(decl) || this.isSeam(decl))) {
      const declared = this.checker.getSignatureFromDeclaration(decl as ts.SignatureDeclaration);
      if (declared && !this.templateParams(decl as ts.SignatureDeclaration).length) {
        const r = this.cpp(declared.getReturnType(), e);
        return r === UNDEF ? "void" : r;
      }
    }
    const r = sig ? this.cpp(sig.getReturnType(), e) : this.narrowedCpp(e);
    return r === UNDEF ? "void" : r;
  }

  /** The arguments of a call to a transpiled function, each converted to its parameter's C++ type. */
  private argsFor(e: ts.CallExpression | ts.NewExpression, decl: ts.SignatureDeclaration): string[] {
    const args = e.arguments ?? ts.factory.createNodeArray();
    const out: string[] = [];
    const sig = this.checker.getResolvedSignature(e as ts.CallExpression);
    const instParams = sig?.getParameters() ?? [];
    let pi = 0;
    const pre: string[] = [];
    // a spread with effects beside another argument with effects: every argument goes through a
    // temporary, in order (`k.blk("marker", X(0.66), X(0.58), 1.45, 1.51, ...zs(1.0, 1.1))`)
    const hasRest = decl.parameters.some((p) => p.dotDotDotToken);
    const inOrder = !hasRest && args.some((a) => !ts.isSpreadElement(a) && this.effectful(a)) && args.some((a) => ts.isSpreadElement(a) && this.effectful(a.expression));
    for (const a of args) {
      if (decl.parameters[pi]?.dotDotDotToken) break;
      if (ts.isSpreadElement(a)) {
        // a tuple spread over the following parameters
        const t = this.checker.getTypeAtLocation(a.expression);
        if (!this.checker.isTupleType(t)) {
          out.push(this.fail(a, "spread of a non-tuple").code);
          continue;
        }
        const n = this.typeArgs(t).length;
        const x = this.narrowed(a.expression);
        const tv = this.tmp("sp");
        const xt = this.tup(x.cpp);
        const xh = this.htup(x.cpp);
        const el = xt?.el ?? x.cpp.match(/^rif::Arr<(.+)>\*$/)?.[1] ?? "double";
        pre.push(`auto ${tv} = ${x.code};`);
        for (let k = 0; k < n; k++) {
          const p = decl.parameters[pi];
          const ek = xh ? xh[k]! : el;
          out.push(this.coerce(xh ? `rif::hget<${k}>(${tv})` : xt ? `${tv}.d[${k}]` : `${tv}->d[${k}]`, ek, p ? this.paramCpp(p, instParams[pi]) : ek, a));
          pi++;
        }
        continue;
      }
      const p = decl.parameters[pi];
      if (!p) {
        out.push(this.exprTo(a, "auto"));
        pi++;
        continue;
      }
      if (p.dotDotDotToken) break;
      const pc = this.paramCpp(p, instParams[pi]);
      const code = this.exprTo(a, pc);
      if (inOrder) {
        const tv = this.tmp("a");
        pre.push(`${pc} ${tv} = ${code};`);
        out.push(tv);
      } else out.push(code);
      pi++;
    }
    // a rest parameter: the remaining arguments as one array
    const restAt = decl.parameters.findIndex((p) => p.dotDotDotToken);
    if (restAt >= 0) {
      const p = decl.parameters[restAt]!;
      const ac = this.paramCpp(p, instParams[restAt]);
      const el = ac.match(/^rif::Arr<(.+)>\*$/)?.[1];
      const rest = args.slice(restAt);
      if (!el) out.push(this.fail(p, `rest parameter of ${ac}`).code);
      else if (rest.length === 1 && ts.isSpreadElement(rest[0]!) && !this.checker.isTupleType(this.checker.getTypeAtLocation(rest[0].expression))) out.push(`rif::slice(${this.exprTo(rest[0].expression, ac)})`);
      else out.push(this.listOf(rest, el));
    }
    // a spread tuple is taken into a temporary first; `ordered` puts it in front of the call
    if (hasRest && pre.length && args.some((a) => !ts.isSpreadElement(a) && this.effectful(a)) && args.some((a) => ts.isSpreadElement(a) && this.effectful(a.expression))) this.fail(e, "a spread with effects beside other arguments with effects");
    this.pendingPre = pre;
    return out;
  }

  /** Declarations `argsFor` needs ahead of the call it built the arguments of (spread tuples). */
  private pendingPre: string[] = [];

  private paramCpp(p: ts.ParameterDeclaration, inst?: ts.Symbol): string {
    const guarded = this.guardedCpp(p);
    if (guarded) return guarded;
    const t = inst ? this.checker.getTypeOfSymbol(inst) : this.checker.getTypeAtLocation(p);
    let c = this.cpp(t, p);
    if (c === UNDEF) c = "rif::Opt<double>";
    const optional = !!(p.questionToken || p.initializer);
    return optional ? this.nullable(this.nonNull(c)) : c;
  }

  private typeArgsOf(e: ts.CallExpression | ts.NewExpression, decl: ts.SignatureDeclaration): string {
    const all = decl.typeParameters ?? [];
    const tps = this.templateParams(decl);
    if (!tps.length) return "";
    if (e.typeArguments?.length === all.length) {
      return `<${e.typeArguments.filter((_, i) => tps.includes(all[i]!)).map((ta) => {
        const c = this.cpp(this.checker.getTypeFromTypeNode(ta), e);
        return c === UNDEF || c === "void" ? "rif::Unit" : c;
      }).join(", ")}>`;
    }
    const bound = new Map<string, ts.Type>();
    const unify = (d: ts.Type, a: ts.Type, depth = 0): void => {
      if (depth > 6) return;
      if (d.flags & ts.TypeFlags.TypeParameter) {
        if (!bound.has(d.symbol.name)) bound.set(d.symbol.name, a);
        return;
      }
      if (d.isUnion()) {
        const rest = d.types.filter((x) => !this.isUndefinedLike(x));
        if (rest.length === 1) unify(rest[0]!, a.isUnion() ? (a.types.find((x) => !this.isUndefinedLike(x)) ?? a) : a, depth + 1);
        return;
      }
      if ((this.checker.isArrayType(d) || this.checker.isTupleType(d)) && (this.checker.isArrayType(a) || this.checker.isTupleType(a))) {
        const da = this.typeArgs(d), aa = this.typeArgs(a);
        if (da.length && aa.length) unify(da[0]!, aa[0]!, depth + 1);
        return;
      }
      // a generic interface or alias (`IceSlot<C>` against `IceSlot<"powerCar" | "coach">`): its arguments
      const dr = d as ts.TypeReference, ar = a as ts.TypeReference;
      if (dr.target && dr.target === ar.target) {
        const da = this.checker.getTypeArguments(dr), aa = this.checker.getTypeArguments(ar);
        da.forEach((x, i) => aa[i] && unify(x, aa[i]!, depth + 1));
        return;
      }
      if (d.aliasSymbol && d.aliasSymbol === a.aliasSymbol && d.aliasTypeArguments && a.aliasTypeArguments) {
        d.aliasTypeArguments.forEach((x, i) => a.aliasTypeArguments![i] && unify(x, a.aliasTypeArguments![i]!, depth + 1));
        return;
      }
      const ds = d.getCallSignatures()[0], as = a.getCallSignatures()[0];
      if (ds && as) {
        ds.getParameters().forEach((p, i) => {
          const q = as.getParameters()[i];
          if (q) unify(this.checker.getTypeOfSymbol(p), this.checker.getTypeOfSymbol(q), depth + 1);
        });
        unify(ds.getReturnType(), as.getReturnType(), depth + 1);
      }
    };
    decl.parameters.forEach((p, i) => {
      const arg = e.arguments?.[i];
      if (!arg || ts.isSpreadElement(arg)) return;
      unify(this.checker.getTypeAtLocation(p), this.checker.getTypeAtLocation(arg));
    });
    const declRet = this.checker.getSignatureFromDeclaration(decl)?.getReturnType();
    if (declRet && ts.isCallExpression(e)) unify(declRet, this.checker.getTypeAtLocation(e));
    // a parameter only a primitive constraint pins down (`C extends string`): the constraint
    for (const tp of tps) {
      if (bound.has(tp.name.text) || !tp.constraint) continue;
      const ct = this.checker.getTypeFromTypeNode(tp.constraint);
      if (ct.flags & (ts.TypeFlags.String | ts.TypeFlags.Number | ts.TypeFlags.Boolean)) bound.set(tp.name.text, ct);
    }
    if (!tps.every((tp) => bound.has(tp.name.text))) {
      this.fail(e, "type arguments not inferred");
      return "";
    }
    return `<${tps.map((tp) => {
      // a template argument is a value type: `void` (a callback that returns nothing) is rif::Unit
      const c = this.cpp(bound.get(tp.name.text)!, e);
      return c === UNDEF || c === "void" ? "rif::Unit" : c;
    }).join(", ")}>`;
  }

  private args(e: ts.CallExpression, types: string[]): string[] {
    return e.arguments.map((a, i) => (ts.isSpreadElement(a) ? this.fail(a, "spread argument").code : this.exprTo(a, types[i] ?? types[types.length - 1] ?? "double")));
  }

  private globalFunction(name: string, e: ts.CallExpression): Out | null {
    const a0 = e.arguments[0];
    switch (name) {
      case "Array": {
        const rc = this.cpp(this.checker.getTypeAtLocation(e), e);
        const el = rc.match(/^rif::Arr<(.+)>\*$/)?.[1] ?? "double";
        if (e.arguments.length !== 1) return this.fail(e, "Array()");
        return { code: `[&]() { auto* _a = rif::Arr<${el}>::make(); _a->setLength(${this.exprTo(a0!, "double")}); return _a; }()`, cpp: `rif::Arr<${el}>*` };
      }
      case "Number": {
        if (!a0) return { code: "0.0", cpp: "double" };
        const b = this.skipParens(a0);
        if (ts.isBinaryExpression(b) && b.operatorToken.kind === ts.SyntaxKind.QuestionQuestionToken) {
          // `Number(p.cars ?? 4)`: each side its own number
          const l = this.narrowed(b.left);
          const t = this.tmp("n");
          return { code: `[&]() -> double { auto ${t} = ${l.code}; return rif::isNullish(${t}) ? rif::toNumber(${this.expr(b.right).code}) : rif::toNumber(${this.coerce(t, l.cpp, this.nonNull(l.cpp), b)}); }()`, cpp: "double" };
        }
        return { code: `rif::toNumber(${this.expr(a0).code})`, cpp: "double" };
      }
      case "parseInt":
        return { code: `rif::parseInt(${this.exprTo(a0!, "rif::Str")}${e.arguments[1] ? `, ${this.exprTo(e.arguments[1], "double")}` : ""})`, cpp: "double" };
      case "parseFloat":
        return { code: `rif::toNumber(${this.exprTo(a0!, "rif::Str")})`, cpp: "double" };
      case "String":
        return { code: `rif::toStr(${this.expr(a0!).code})`, cpp: "rif::Str" };
      case "Boolean":
        return { code: this.cond(a0!), cpp: "bool" };
      case "isFinite":
        return { code: `rif::isFinite(${this.exprTo(a0!, "double")})`, cpp: "bool" };
      case "isNaN":
        return { code: `std::isnan(${this.exprTo(a0!, "double")})`, cpp: "bool" };
    }
    return null;
  }

  private globalCall(ns: string, name: string, e: ts.CallExpression): Out | null {
    const args = e.arguments;
    if (ns === "Math") {
      if (name === "min" || name === "max") {
        const fn = name === "min" ? "rif::jsMin" : "rif::jsMax";
        if (args.length === 1 && ts.isSpreadElement(args[0]!)) return { code: `rif::${name}Of(${this.spreadSource(args[0].expression)})`, cpp: "double" };
        if (args.some(ts.isSpreadElement)) return { code: `rif::${name}Of(${this.listOf(args, "double")})`, cpp: "double" };
        return this.ordered(args, this.args(e, ["double"]), (a) => `${fn}(${a.join(", ")})`, "double");
      }
      if (name === "hypot") {
        if (args.length === 1 && ts.isSpreadElement(args[0]!)) return { code: `rif::hypotOf(${this.spreadSource(args[0].expression)})`, cpp: "double" };
        if (args.some(ts.isSpreadElement)) return this.fail(e, "Math.hypot with spreads");
        if (args.length > 4) return this.fail(e, "Math.hypot of more than four");
        return this.ordered(args, this.args(e, ["double"]), (a) => `rif::jsmath::hypot(${a.join(", ")})`, "double");
      }
      if (name === "random") return this.fail(e, "Math.random");
      const f = MATH_FN[name];
      if (!f) return this.fail(e, `Math.${name}`);
      return this.ordered(args, this.args(e, ["double"]), (a) => `${f}(${a.join(", ")})`, "double");
    }
    if (ns === "Number") {
      if (name === "isFinite") return { code: `rif::isFinite(${this.exprTo(args[0]!, "double")})`, cpp: "bool" };
      if (name === "isInteger") return { code: `rif::isInteger(${this.exprTo(args[0]!, "double")})`, cpp: "bool" };
      if (name === "isNaN") return { code: `std::isnan(${this.exprTo(args[0]!, "double")})`, cpp: "bool" };
      return this.fail(e, `Number.${name}`);
    }
    if (ns === "Object") return this.objectCall(name, e);
    if (ns === "Array") {
      if (name === "from") {
        const a0 = args[0]!;
        if (ts.isObjectLiteralExpression(a0) && a0.properties.length === 1 && a0.properties[0]!.name?.getText() === "length" && args[1]) {
          const len = this.exprTo((a0.properties[0] as ts.PropertyAssignment).initializer, "double");
          const fnNode = this.skipParens(args[1]);
          if (!ts.isArrowFunction(fnNode)) {
            const f = this.narrowed(args[1]);
            const rc = this.cpp(this.checker.getTypeAtLocation(e), e);
            const n = this.fnParts(f.cpp).length;
            if (!f.cpp.startsWith("rif::Fn<") || n > 2) return this.fail(e, "Array.from with this function");
            const call = n === 0 ? "_f()" : n === 1 ? `_f(rif::undef<${this.fnParts(f.cpp)[0]}>())` : `_f(rif::undef<${this.fnParts(f.cpp)[0]}>(), _i)`;
            return { code: `[&]() { auto _f = ${f.code}; return rif::arrayFrom(${len}, [&](double _i) { (void)_i; return ${call}; }); }()`, cpp: rc };
          }
          const rc = this.cpp(this.checker.getTypeAtLocation(e), e);
          const el = rc.match(/^rif::Arr<(.+)>\*$/)?.[1] ?? "double";
          // (_, i) => ...: the element is undefined, the index is what the code reads
          const lam = this.lambda(fnNode, "", { fixedParams: [UNDEF, "double"], ret: el });
          return { code: `rif::arrayFrom(${len}, [&, _f = ${lam.code}](double _i) mutable { rif::Unit _u{}; return rif::callback(_f, _u, uint32_t(_i)); })`, cpp: rc };
        }
        const x = this.expr(a0);
        if (/^rif::Set<.+>\*$/.test(x.cpp)) return { code: `rif::setValues(${x.code})`, cpp: x.cpp.replace("rif::Set<", "rif::Arr<") };
        if (/^rif::Arr<.+>\*$/.test(x.cpp) && !args[1]) return { code: `rif::slice(${x.code})`, cpp: x.cpp };
        return this.fail(e, "Array.from");
      }
      if (name === "isArray") {
        const x = this.expr(args[0]!);
        const u = this.unionParts(x.cpp);
        const isArr = (c: string) => /^rif::Arr<.+>\*$/.test(c) || !!this.tup(c) || !!this.htup(c);
        if (u) return { code: this.unionTest(x.code, x.cpp, isArr), cpp: "bool" };
        if (isArr(this.nonNull(x.cpp))) return { code: /^rif::Arr/.test(x.cpp) ? `(${x.code} != nullptr)` : "true", cpp: "bool" };
        return { code: `((void)(${x.code}), false)`, cpp: "bool" };
      }
    }
    if (ns === "JSON" && name === "stringify" && args.length === 1) {
      const x = this.narrowed(args[0]!);
      const j = this.json(x.code, x.cpp, args[0]!);
      return j ? { code: `rif::strOf(${j})`, cpp: "rif::Str" } : this.fail(e, `JSON.stringify of ${x.cpp}`);
    }
    if (ns === "JSON" || ns === "console") return this.fail(e, `${ns}.${name}`);
    return null;
  }

  /** C++ building the JSON text of `code` (a std::string expression), or null where the type has none. */
  private json(code: string, cpp: string, node: ts.Node, depth = 0): string | null {
    if (depth > 8) return null;
    const v = `_j${depth}`;
    if (cpp === "double") return `rif::jsonNum(${code})`;
    if (cpp === "bool") return `std::string((${code}) ? "true" : "false")`;
    if (cpp === "rif::Str") return `rif::jsonStr(${code})`;
    const opt = cpp.match(/^rif::Opt<(.+)>$/);
    if (opt) {
      const inner = this.json(`${v}.v`, opt[1]!, node, depth + 1);
      return inner && `[&](auto ${v}) -> std::string { return ${v}.has ? ${inner} : std::string("null"); }(${code})`;
    }
    const arr = cpp.match(/^rif::Arr<(.+)>\*$/);
    const tu = this.tup(cpp);
    if (arr || tu) {
      const el = arr ? arr[1]! : tu!.el;
      const inner = this.json(`${v}e`, el, node, depth + 1);
      if (!inner) return null;
      const n = arr ? `${v}->n` : `${tu!.n}u`;
      const at = arr ? `${v}->d[_i${depth}]` : `${v}.d[_i${depth}]`;
      return `[&](auto ${v}) -> std::string { std::string _s = "["; for (uint32_t _i${depth} = 0; _i${depth} < ${n}; _i${depth}++) { if (_i${depth}) _s += ","; auto ${v}e = ${at}; _s += ${inner}; } return _s + "]"; }(${code})`;
    }
    const rec = cpp.match(/^rif::Rec<(.+)>\*$/);
    if (rec) {
      // keys in insertion order (the generator's records have no integer-like keys, which JS would sort first)
      const inner = this.json(`_v${depth}`, rec[1]!, node, depth + 1);
      if (!inner) return null;
      return `[&](auto ${v}) -> std::string { std::string _s = "{"; bool _first = true; ${v}->each([&](const rif::Str& _k${depth}, ${rec[1]}& _v${depth}) { if (!_first) _s += ","; _first = false; _s += rif::jsonStr(_k${depth}) + ":" + ${inner}; }); return _s + "}"; }(${code})`;
    }
    const ht = this.htup(cpp);
    if (ht) {
      const parts = ht.map((c, i) => this.json(`rif::hget<${i}>(${v})`, c, node, depth + 1));
      if (parts.some((x) => !x)) return null;
      return `[&](const auto& ${v}) -> std::string { return "[" + ${parts.join(` + "," + `)} + "]"; }(${code})`;
    }
    const sid = this.shapeId(cpp);
    if (sid !== null) {
      const fields = this.canon(sid).fields;
      const lines: string[] = [];
      for (const f of fields) {
        const nullable = f.cpp.startsWith("rif::Opt<") || f.cpp === "rif::Str" || f.cpp.endsWith("*");
        const read = f.cpp.startsWith("rif::Opt<") ? `${v}->${f.cname}.v` : `${v}->${f.cname}`;
        const inner = this.json(read, this.nonNull(f.cpp), node, depth + 1);
        if (!inner) return null;
        const put = `{ if (!_first) _s += ","; _first = false; _s += ${JSON.stringify(JSON.stringify(f.name) + ":")}; _s += ${inner}; }`;
        lines.push(nullable ? `if (!rif::isNullish(${v}->${f.cname})) ${put}` : put);
      }
      return `[&](auto* ${v}) -> std::string { if (!${v}) return "null"; std::string _s = "{"; bool _first = true; ${lines.join(" ")} return _s + "}"; }(${code})`;
    }
    void node;
    return null;
  }

  /** Arguments with spreads as one array of `el`, built in order. */
  private listOf(args: readonly ts.Expression[], el: string): string {
    const a = this.tmp("arr");
    const arrCpp = `rif::Arr<${el}>*`;
    const parts = args.map((x) => (ts.isSpreadElement(x) ? this.spreadInto(a, arrCpp, x.expression) : `rif::push(${a}, ${this.exprTo(x, el)});`));
    return `[&]() { auto* ${a} = rif::Arr<${el}>::make(); ${parts.join(" ")} return ${a}; }()`;
  }

  /** Object.keys / values / entries / fromEntries / assign over records and structs. */
  private objectCall(name: string, e: ts.CallExpression): Out {
    const args = e.arguments;
    const rc = this.cpp(this.checker.getTypeAtLocation(e), e);
    if (name === "fromEntries") {
      const rec = rc.match(/^rif::Rec<(.+)>\*$/);
      if (!rec) return this.fail(e, `Object.fromEntries as ${rc}`);
      let x = this.narrowed(args[0]!);
      const xt = this.tup(x.cpp);
      if (xt) x = { code: `rif::toArr(${x.code})`, cpp: `rif::Arr<${xt.el}>*` };
      const el = x.cpp.match(/^rif::Arr<(.+)>\*$/)?.[1];
      const ht = el ? this.htup(el) : null;
      const tu = el ? this.tup(el) : null;
      if (!ht && !tu) return this.fail(e, `Object.fromEntries of ${x.cpp}`);
      const k = ht ? ht[0]! : tu!.el;
      const v = ht ? ht[1]! : tu!.el;
      const read = (i: number) => (ht ? `rif::hget<${i}>(_e)` : `_e.d[${i}]`);
      return { code: `[&]() { auto* _r = ${rc.replace(/\*$/, "")}::make(); auto* _a = ${x.code}; for (uint32_t _i = 0; _i < _a->n; _i++) { const auto& _e = _a->d[_i]; _r->set(${this.coerce(read(0), k, "rif::Str", e)}, ${this.coerce(read(1), v, rec[1]!, e)}); } return _r; }()`, cpp: rc };
    }
    if (name === "assign") {
      const target = args[0]!;
      const t = this.tmp("as");
      const tl = this.skipParens(target);
      const x = ts.isObjectLiteralExpression(tl) && !tl.properties.length ? { code: /^rif::Rec<.+>\*$/.test(rc) ? `${rc.replace(/\*$/, "")}::make()` : `rif::make<${rc.replace(/\*$/, "")}>()`, cpp: rc } : this.expr(target);
      const xc = this.nonNull(x.cpp);
      const lines: string[] = [];
      for (const a of args.slice(1)) {
        if (ts.isSpreadElement(a)) {
          let sx = this.narrowed(a.expression);
          const st = this.tup(sx.cpp);
          if (st) sx = { code: `rif::toArr(${sx.code})`, cpp: `rif::Arr<${st.el}>*` };
          const el = sx.cpp.match(/^rif::Arr<(.+)>\*$/)?.[1];
          if (!el) return this.fail(a, `Object.assign spread of ${sx.cpp}`);
          lines.push(`{ auto* _sa = ${sx.code}; for (uint32_t _i = 0; _i < _sa->n; _i++) { ${this.assignInto(t, xc, "_sa->d[_i]", el, a)} } }`);
        } else {
          const sx = this.narrowed(a);
          lines.push(`{ auto _sv = ${sx.code}; ${this.assignInto(t, xc, "_sv", this.nonNull(sx.cpp), a)} }`);
        }
      }
      return { code: `[&]() { auto* ${t} = ${x.code}; ${lines.join(" ")} return ${t}; }()`, cpp: xc };
    }
    const x = this.narrowed(args[0]!);
    const xc = this.nonNull(x.cpp);
    const rec = xc.match(/^rif::Rec<(.+)>\*$/);
    if (rec) {
      if (name === "keys") return { code: `rif::keys(${x.code})`, cpp: "rif::Arr<rif::Str>*" };
      if (name === "values") return { code: this.coerce(`rif::values(${x.code})`, `rif::Arr<${rec[1]}>*`, rc, e), cpp: rc };
      if (name === "entries") return { code: this.coerce(`rif::entries(${x.code})`, `rif::Arr<rif::HTup<rif::Str, ${rec[1]}>>*`, rc, e), cpp: rc };
      return this.fail(e, `Object.${name}`);
    }
    const sid = this.shapeId(xc);
    if (sid !== null) {
      const fields = this.canon(sid).fields;
      const t = this.tmp("o");
      if (name === "keys") return { code: `rif::Arr<rif::Str>::of({${fields.map((f) => this.str(f.name)).join(", ")}})`, cpp: "rif::Arr<rif::Str>*" };
      const el = rc.match(/^rif::Arr<(.+)>\*$/)?.[1];
      if (!el) return this.fail(e, `Object.${name} as ${rc}`);
      const vc = name === "entries" ? this.htup(el)?.[1] : el;
      if (!vc) return this.fail(e, `Object.${name} as ${rc}`);
      // an optional field that is absent is not listed
      const items = fields.map((f) => {
        const val = this.coerce(f.cpp.startsWith("rif::Opt<") ? `${t}->${f.cname}.v` : `${t}->${f.cname}`, this.nonNull(f.cpp), vc, e);
        const item = name === "entries" ? `${el}::of(${this.str(f.name)}, ${val})` : name === "values" ? val : null;
        if (!item) return null;
        const absent = f.cpp.startsWith("rif::Opt<") || f.cpp === "rif::Str" || f.cpp.endsWith("*") || f.cpp.startsWith("rif::Fn<") ? `if (!rif::isNullish(${t}->${f.cname})) ` : "";
        return `${absent}rif::push(_r, ${item});`;
      });
      if (items.some((i) => i === null)) return this.fail(e, `Object.${name}`);
      return { code: `[&]() { auto* ${t} = ${x.code}; auto* _r = ${rc.replace(/\*$/, "")}::make(); ${items.join(" ")} return _r; }()`, cpp: rc };
    }
    return this.fail(e, `Object.${name} of ${xc}`);
  }

  /** Statements copying the own fields of `src` (of `srcCpp`) into the object `dst` (of `dstCpp`). */
  private assignInto(dst: string, dstCpp: string, src: string, srcCpp: string, node: ts.Node): string {
    const drec = dstCpp.match(/^rif::Rec<(.+)>\*$/);
    const srec = srcCpp.match(/^rif::Rec<(.+)>\*$/);
    if (drec && srec) {
      if (this.sameCpp(drec[1]!, srec[1]!)) return `rif::assignRec(${dst}, ${src});`;
      return `if (${src}) ${src}->each([&](const rif::Str& _k, ${srec[1]}& _v) { ${dst}->set(_k, ${this.coerce("_v", srec[1]!, drec[1]!, node)}); });`;
    }
    const ssid = this.shapeId(srcCpp);
    if (drec && ssid !== null) {
      return `if (${src}) { ${this.canon(ssid).fields.map((f) => {
        const read = `${src}->${f.cname}`;
        const opt = f.cpp.startsWith("rif::Opt<") || f.cpp === "rif::Str" || f.cpp.endsWith("*") || f.cpp.startsWith("rif::Fn<") || !!this.unionParts(f.cpp);
        return `${opt ? `if (!rif::isNullish(${read})) ` : ""}${dst}->set(${this.str(f.name)}, ${this.coerce(f.cpp.startsWith("rif::Opt<") ? `${read}.v` : read, this.nonNull(f.cpp), drec[1]!, node)});`;
      }).join(" ")} }`;
    }
    this.fail(node, `Object.assign of ${srcCpp} into ${dstCpp}`);
    return "";
  }

  /** A spread's source for Math.min/max/hypot: a number tuple as it is, anything else as a number array. */
  private spreadSource(x: ts.Expression): string {
    const o = this.narrowed(x);
    const tu = this.tup(o.cpp);
    if (tu && tu.el === "double") return o.code;
    return this.exprTo(x, "rif::Arr<double>*");
  }

  /**
   * Refuses a write into a local that holds an array converted from another element type
   * (`const parts = inside.parts`, typed apart from MeshCore's): C++ made it a copy.
   */
  private writeIntoCopy(receiver: ts.Expression, objCpp: string, what: string, at: ts.Node): Out | null {
    const recv = this.skipParens(receiver);
    const d = ts.isIdentifier(recv) ? this.checker.getSymbolAtLocation(recv)?.valueDeclaration : undefined;
    let init = d && ts.isVariableDeclaration(d) ? d.initializer : undefined;
    while (init && (ts.isParenthesizedExpression(init) || ts.isNonNullExpression(init))) init = init.expression;
    // only a read of an existing array is converted; a literal or a call makes a new one
    const read = init && (ts.isIdentifier(init) || ts.isPropertyAccessExpression(init) || ts.isElementAccessExpression(init));
    if (d && ts.isVariableDeclaration(d) && init && read && ts.isIdentifier(d.name)) {
      const from = this.nonNull(this.cpp(this.checker.getTypeAtLocation(init), init));
      if (/^rif::Arr<.+>\*$/.test(from) && !this.sameCpp(from, objCpp))
        return this.fail(at, `${what} into ${d.name.text}, an array converted from ${init.getText().slice(0, 40)}: C++ made it a copy, and the write would not reach the original (type them alike)`);
    }
    return null;
  }

  private arrayCall(obj: string, objCpp: string, name: string, e: ts.CallExpression): Out {
    const el = objCpp.match(/^rif::Arr<(.+)>\*$/)![1]!;
    const args = e.arguments;
    if (ARRAY_MUTATORS.has(name) && ts.isPropertyAccessExpression(e.expression)) {
      const copied = this.writeIntoCopy(e.expression.expression, objCpp, `${name}()`, e);
      if (copied) return copied;
    }
    const cb = (i: number, params: string[], ret?: string): string => {
      const a = args[i]!;
      const n = this.skipParens(a);
      if (ts.isArrowFunction(n) || ts.isFunctionExpression(n)) return this.lambda(n, "", { fixedParams: params, ret }).code;
      const x = this.expr(a);
      return x.code;
    };
    const resultCpp = () => {
      const r = this.cpp(this.checker.getTypeAtLocation(e), e);
      // `units.map(() => null)`: an array of nothing, typed where it goes
      if (r === `rif::Arr<${UNDEF}>*`) {
        const t = this.targetCpp(e);
        if (/^rif::Arr<.+>\*$/.test(t) && t !== r) return t;
      }
      return r;
    };
    switch (name) {
      case "push": {
        if (args.some(ts.isSpreadElement)) {
          // statement form handled by exprStatement; as a value, gather first
          const parts = args.map((a) => (ts.isSpreadElement(a) ? `rif::pushAll(${obj}, ${this.exprTo(a.expression, objCpp)})` : `rif::push(${obj}, ${this.exprTo(a, el)})`));
          return { code: `[&]() { ${parts.join("; ")}; return ${obj}->length(); }()`, cpp: "double" };
        }
        const vals = args.map((a) => this.exprTo(a, el));
        return this.ordered(args, vals, (a) => `rif::push(${obj}, ${a.join(", ")})`, "double");
      }
      case "pop":
        return { code: `rif::pop(${obj})`, cpp: el };
      case "shift":
        return { code: `rif::shift(${obj})`, cpp: el };
      case "map": {
        const rc = resultCpp();
        const rel = rc.match(/^rif::Arr<(.+)>\*$/)?.[1];
        return { code: `rif::mapTo<${rel}>(${obj}, ${cb(0, [el, "double"], rel)})`, cpp: rc };
      }
      case "flatMap": {
        const rc = resultCpp();
        return { code: `rif::flatMap(${obj}, ${cb(0, [el, "double"], rc)})`, cpp: rc };
      }
      case "forEach":
        return { code: `rif::forEach(${obj}, ${cb(0, [el, "double"])})`, cpp: "void" };
      case "filter":
        return { code: `rif::filter(${obj}, ${cb(0, [el, "double"])})`, cpp: objCpp };
      case "some":
        return { code: `rif::some(${obj}, ${cb(0, [el, "double"])})`, cpp: "bool" };
      case "every":
        return { code: `rif::every(${obj}, ${cb(0, [el, "double"])})`, cpp: "bool" };
      case "findIndex":
        return { code: `rif::findIndex(${obj}, ${cb(0, [el, "double"])})`, cpp: "double" };
      case "find":
        return { code: `rif::find(${obj}, ${cb(0, [el, "double"])})`, cpp: this.nullable(el) };
      case "reduce": {
        if (args.length < 2) return { code: `rif::reduce1(${obj}, ${cb(0, [el, el, "double"], el)})`, cpp: el };
        const rc = this.cpp(this.checker.getTypeAtLocation(e), e);
        return { code: `rif::reduce(${obj}, ${cb(0, [rc, el, "double"], rc)}, ${this.exprTo(args[1]!, rc)})`, cpp: rc };
      }
      case "includes":
        return { code: `rif::includes(${obj}, ${this.exprTo(args[0]!, el)})`, cpp: "bool" };
      case "indexOf":
        return { code: `rif::indexOf(${obj}, ${this.exprTo(args[0]!, el)})`, cpp: "double" };
      case "slice":
        return { code: `rif::slice(${obj}${args.map((a) => `, ${this.exprTo(a, "double")}`).join("")})`, cpp: objCpp };
      case "splice":
        if (args.length === 1) return { code: `rif::splice(${obj}, ${this.exprTo(args[0]!, "double")}, std::numeric_limits<double>::infinity())`, cpp: objCpp };
        if (args.length > 2) return { code: `rif::spliceIns(${obj}, ${this.exprTo(args[0]!, "double")}, ${this.exprTo(args[1]!, "double")}, ${this.listOf(args.slice(2), el)})`, cpp: objCpp };
        if (args.length !== 2) return this.fail(e, "splice with insertions");
        return { code: `rif::splice(${obj}, ${this.exprTo(args[0]!, "double")}, ${this.exprTo(args[1]!, "double")})`, cpp: objCpp };
      case "sort":
        if (!args.length) return { code: `rif::sortDefault(${obj})`, cpp: objCpp };
        return { code: `rif::sort(${obj}, ${cb(0, [el, el], "double")})`, cpp: objCpp };
      case "reverse":
        return { code: `rif::reverse(${obj})`, cpp: objCpp };
      case "concat":
        if (!args.length) return { code: `rif::slice(${obj})`, cpp: objCpp };
        if (args.length !== 1 || ts.isSpreadElement(args[0]!)) {
          const a = this.tmp("cc");
          const parts = args.map((x) => (ts.isSpreadElement(x) ? this.fail(x, "spread into concat").code + ";" : this.spreadInto(a, objCpp, x)));
          return { code: `[&]() { auto* ${a} = rif::slice(${obj}); ${parts.join(" ")} return ${a}; }()`, cpp: objCpp };
        }
        return { code: `rif::concat(${obj}, ${this.exprTo(args[0]!, objCpp)})`, cpp: objCpp };
      case "join":
        return { code: `rif::join(${obj}${args[0] ? `, ${this.exprTo(args[0], "rif::Str")}` : ""})`, cpp: "rif::Str" };
      case "fill":
        return { code: `rif::fill(${obj}, ${this.exprTo(args[0]!, el)})`, cpp: objCpp };
      case "unshift": {
        if (args.some(ts.isSpreadElement)) return this.fail(e, "unshift with a spread");
        const vals = args.map((a) => this.exprTo(a, el));
        return this.ordered(args, vals, (a) => `rif::unshift(${obj}${a.map((x) => `, ${x}`).join("")})`, "double");
      }
      case "flat":
        if (args.length) return this.fail(e, "flat with a depth");
        return { code: `rif::flat(${obj})`, cpp: resultCpp() };
      case "lastIndexOf":
        return { code: `rif::lastIndexOf(${obj}, ${this.exprTo(args[0]!, el)})`, cpp: "double" };
      case "findLast":
        return { code: `rif::findLast(${obj}, ${cb(0, [el, "double"])})`, cpp: this.nullable(el) };
      case "findLastIndex":
        return { code: `rif::findLastIndex(${obj}, ${cb(0, [el, "double"])})`, cpp: "double" };
      case "at":
        return { code: `rif::atRel(${obj}, ${this.exprTo(args[0]!, "double")})`, cpp: this.nullable(el) };
      case "keys":
        return { code: `rif::indices(${obj})`, cpp: "rif::Arr<double>*" };
      case "values":
        return { code: `rif::slice(${obj})`, cpp: objCpp };
      case "entries":
        return { code: `rif::mapTo<rif::HTup<double, ${el}>>(${obj}, [](${el} _x, double _i) { return rif::HTup<double, ${el}>::of(_i, _x); })`, cpp: `rif::Arr<rif::HTup<double, ${el}>>*` };
    }
    return this.fail(e, `array method ${name}`);
  }

  private stringCall(obj: string, name: string, e: ts.CallExpression): Out {
    const a = e.arguments;
    switch (name) {
      case "slice":
      case "substring":
        if (name === "substring") return this.fail(e, "substring");
        return { code: `rif::slice(${obj}${a.map((x) => `, ${this.exprTo(x, "double")}`).join("")})`, cpp: "rif::Str" };
      case "startsWith":
        return { code: `rif::startsWith(${obj}, ${this.exprTo(a[0]!, "rif::Str")})`, cpp: "bool" };
      case "endsWith":
        return { code: `rif::endsWith(${obj}, ${this.exprTo(a[0]!, "rif::Str")})`, cpp: "bool" };
      case "includes":
        return { code: `rif::strIncludes(${obj}, ${this.exprTo(a[0]!, "rif::Str")})`, cpp: "bool" };
      case "toUpperCase":
      case "toLowerCase":
      case "trim":
        return { code: `rif::${name}(${obj})`, cpp: "rif::Str" };
      case "charAt":
        return { code: `rif::charAt(${obj}, ${a[0] ? this.exprTo(a[0], "double") : "0.0"})`, cpp: "rif::Str" };
      case "charCodeAt":
        return { code: `rif::charCodeAt(${obj}, ${a[0] ? this.exprTo(a[0], "double") : "0.0"})`, cpp: "double" };
      case "repeat":
        return { code: `rif::repeat(${obj}, ${this.exprTo(a[0]!, "double")})`, cpp: "rif::Str" };
      case "padStart":
      case "padEnd":
        return { code: `rif::${name}(${obj}, ${this.exprTo(a[0]!, "double")}${a[1] ? `, ${this.exprTo(a[1], "rif::Str")}` : ""})`, cpp: "rif::Str" };
      case "indexOf":
        if (a.length !== 1) return this.fail(e, "indexOf with a start");
        return { code: `rif::strIndexOf(${obj}, ${this.exprTo(a[0]!, "rif::Str")})`, cpp: "double" };
      case "lastIndexOf":
        if (a.length !== 1) return this.fail(e, "lastIndexOf with a start");
        return { code: `rif::strLastIndexOf(${obj}, ${this.exprTo(a[0]!, "rif::Str")})`, cpp: "double" };
      case "toString":
        return { code: obj, cpp: "rif::Str" };
      case "localeCompare":
        return { code: `rif::localeCompare(${obj}, ${this.exprTo(a[0]!, "rif::Str")})`, cpp: "double" };
      case "split":
        if (a.length !== 1 || ts.isRegularExpressionLiteral(this.skipParens(a[0]!))) return this.regexCall(obj, name, e);
        return { code: `rif::split(${obj}, ${this.exprTo(a[0]!, "rif::Str")})`, cpp: "rif::Arr<rif::Str>*" };
      case "replace":
      case "replaceAll":
        if (ts.isRegularExpressionLiteral(this.skipParens(a[0]!))) return this.regexCall(obj, name, e);
        if (!this.isStringType(a[1]!)) return this.fail(e, `${name} with a function`);
        return { code: `rif::replaceStr(${obj}, ${this.exprTo(a[0]!, "rif::Str")}, ${this.exprTo(a[1]!, "rif::Str")}, ${name === "replaceAll"})`, cpp: "rif::Str" };
      case "match":
      case "search":
        return this.regexCall(obj, name, e);
    }
    return this.fail(e, `string method ${name}`);
  }

  private isStringType(e: ts.Expression): boolean {
    return !!(this.checker.getTypeAtLocation(e).flags & ts.TypeFlags.StringLike);
  }

  /** A string method with a regular expression: the patterns the runtime's engine takes (rif/regex). */
  private regexCall(obj: string, name: string, e: ts.CallExpression): Out {
    const a = e.arguments;
    const re = this.regex(a[0]!);
    if (!re) return this.fail(e, `${name} with a computed pattern`);
    switch (name) {
      case "split":
        return { code: `rif::reSplit(${re}, ${obj})`, cpp: "rif::Arr<rif::Str>*" };
      case "replace":
      case "replaceAll":
        if (!this.isStringType(a[1]!)) {
          const fnNode = this.skipParens(a[1]!);
          if (!ts.isArrowFunction(fnNode) && !ts.isFunctionExpression(fnNode)) return this.fail(e, `${name} with a function value`);
          const n = fnNode.parameters.length;
          const lam = this.lambda(fnNode, "", { fixedParams: fnNode.parameters.map(() => "rif::Str"), ret: "rif::Str" });
          const args = Array.from({ length: n }, (_, i) => `rif::at(_m, ${i})`);
          return { code: `rif::reReplaceFn(${re}, ${obj}, ${name === "replaceAll"}, rif::Fn<rif::Str(rif::Arr<rif::Str>*)>([=](rif::Arr<rif::Str>* _m) { auto _f = ${lam.code}; return _f(${args.join(", ")}); }))`, cpp: "rif::Str" };
        }
        return { code: `rif::reReplace(${re}, ${obj}, ${this.exprTo(a[1]!, "rif::Str")}, ${name === "replaceAll"})`, cpp: "rif::Str" };
      case "search":
        return { code: `rif::reSearch(${re}, ${obj})`, cpp: "double" };
      case "match": {
        const rc = this.cpp(this.checker.getTypeAtLocation(e), e);
        return { code: `rif::reMatch(${re}, ${obj})`, cpp: rc };
      }
    }
    return this.fail(e, `regex ${name}`);
  }

  /** A regular expression literal as the runtime's compiled pattern, made once. */
  private regex(e: ts.Expression): string | null {
    const x = this.skipParens(e);
    if (!ts.isRegularExpressionLiteral(x)) return null;
    const text = x.text;
    const slash = text.lastIndexOf("/");
    const body = text.slice(1, slash);
    const flags = text.slice(slash + 1);
    if (/[^gi]/.test(flags)) {
      this.fail(e, `regex flags ${flags}`);
      return null;
    }
    return `rif::regexOf(${this.str(body)}, ${flags.includes("i")}, ${flags.includes("g")})`;
  }

  private tableCall(obj: string, objCpp: string, name: string, e: ts.CallExpression): Out {
    const m = objCpp.match(/^rif::(Map|Set|Rec)<(.+)>\*$/)!;
    const kind = m[1]!;
    const parts = this.splitTop(m[2]!);
    const k = kind === "Rec" ? "rif::Str" : parts[0]!;
    const v = kind === "Map" ? parts[1]! : kind === "Rec" ? parts[0]! : "rif::Unit";
    const a = e.arguments;
    switch (name) {
      case "get":
        return { code: `rif::get(${obj}, ${this.exprTo(a[0]!, k)})`, cpp: this.nullable(v) };
      case "set":
        return { code: `(${obj}->set(${this.exprTo(a[0]!, k)}, ${this.exprTo(a[1]!, v)}), ${obj})`, cpp: objCpp };
      case "has":
        return { code: `${obj}->has(${this.exprTo(a[0]!, k)})`, cpp: "bool" };
      case "add":
        return { code: `(${obj}->set(${this.exprTo(a[0]!, k)}, rif::Unit{}), ${obj})`, cpp: objCpp };
      case "delete":
        return { code: `${obj}->remove(${this.exprTo(a[0]!, k)})`, cpp: "bool" };
      case "keys":
        return { code: `rif::keys(${obj})`, cpp: `rif::Arr<${k}>*` };
      case "entries":
        return { code: `rif::tableEntries(${obj})`, cpp: `rif::Arr<rif::HTup<${k}, ${v}>>*` };
      case "clear":
        return { code: `rif::clear(${obj})`, cpp: "void" };
      case "forEach": {
        const fnNode = this.skipParens(a[0]!);
        if (!ts.isArrowFunction(fnNode) && !ts.isFunctionExpression(fnNode)) return this.fail(e, `${kind} forEach with a function value`);
        const lam = this.lambda(fnNode, "", { fixedParams: kind === "Set" ? [k, k] : [v, k], ret: "void" });
        return { code: kind === "Set" ? `${obj}->each([&, _f = ${lam.code}](const ${k}& _k, rif::Unit&) mutable { rif::callOpt(_f, _k, _k); })` : `${obj}->each([&, _f = ${lam.code}](const ${k}& _k, ${v}& _v) mutable { rif::callOpt(_f, _v, _k); })`, cpp: "void" };
      }
      case "values":
        return { code: kind === "Set" ? `rif::keys(${obj})` : `rif::values(${obj})`, cpp: `rif::Arr<${kind === "Set" ? k : v}>*` };
    }
    return this.fail(e, `${kind} method ${name}`);
  }

  private splitTop(s: string): string[] {
    const out: string[] = [];
    let depth = 0, cur = "";
    for (const ch of s) {
      if (ch === "<" || ch === "(") depth++;
      if (ch === ">" || ch === ")") depth--;
      if (ch === "," && depth === 0) {
        out.push(cur.trim());
        cur = "";
      } else cur += ch;
    }
    if (cur.trim()) out.push(cur.trim());
    return out;
  }

  private newExpr(e: ts.NewExpression): Out {
    const callee = e.expression;
    const t = this.cpp(this.checker.getTypeAtLocation(e), e);
    if (ts.isIdentifier(callee)) {
      const sym = this.resolve(this.checker.getSymbolAtLocation(callee));
      const decl = sym?.declarations?.find(ts.isClassDeclaration);
      if (decl && (this.inGenerator(decl) || this.isSeam(decl))) {
        const cls = this.inGenerator(decl) ? this.className(decl) : decl.name!.text;
        let ctor: ts.ConstructorDeclaration | undefined;
        for (let c: ts.ClassDeclaration | null = decl; c && !ctor; c = this.baseOf(c)) ctor = c.members.find(ts.isConstructorDeclaration);
        const args = ctor ? this.argsFor(e, ctor) : [];
        return this.ordered(e.arguments ?? [], args, (a) => `rif::construct<${cls}>(${a.join(", ")})`, `${cls}*`);
      }
      const args = e.arguments ?? [];
      switch (callee.text) {
        case "Map":
        case "WeakMap": {
          if (!args.length) return { code: `${t.replace(/\*$/, "")}::${this.keptNews.has(e) ? "makeKept" : "make"}()`, cpp: t };
          const m = t.match(/^rif::Map<(.+)>\*$/);
          if (!m) return this.fail(e, `new Map as ${t}`);
          const [k, v] = this.splitTop(m[1]!);
          const x = this.narrowed(args[0]!);
          const el = x.cpp.match(/^rif::Arr<(.+)>\*$/)?.[1];
          const ht = el ? this.htup(el) : null;
          const tu = el ? this.tup(el) : null;
          if (!ht && !tu) return this.fail(e, `new Map of ${x.cpp}`);
          const read = (i: number) => (ht ? `rif::hget<${i}>(_e)` : `_e.d[${i}]`);
          const ek = ht ? ht[0]! : tu!.el, ev = ht ? ht[1]! : tu!.el;
          return { code: `[&]() { auto* _r = ${t.replace(/\*$/, "")}::make(); auto* _a = ${x.code}; for (uint32_t _i = 0; _i < _a->n; _i++) { const auto& _e = _a->d[_i]; _r->set(${this.coerce(read(0), ek, k!, e)}, ${this.coerce(read(1), ev, v!, e)}); } return _r; }()`, cpp: t };
        }
        case "Float64Array": {
          if (args.length !== 1) return this.fail(e, "new Float64Array");
          const x = this.narrowed(args[0]!);
          if (this.nonNull(x.cpp) === "double") return { code: `rif::Arr<double>::filled(rif::ix(${x.code}), 0.0)`, cpp: "rif::Arr<double>*" };
          return { code: `rif::slice(${this.exprTo(args[0]!, "rif::Arr<double>*")})`, cpp: "rif::Arr<double>*" };
        }
        case "Set": {
          if (!args.length) return { code: `${t.replace(/\*$/, "")}::make()`, cpp: t };
          const el = t.match(/^rif::Set<(.+)>\*$/)![1];
          return { code: `rif::setOf(${this.exprTo(args[0]!, `rif::Arr<${el}>*`)})`, cpp: t };
        }
        case "Array": {
          const el = t.match(/^rif::Arr<(.+)>\*$/)?.[1] ?? "double";
          if (args.length !== 1) return this.fail(e, "new Array");
          return { code: `[&]() { auto* _a = rif::Arr<${el}>::make(); _a->setLength(${this.exprTo(args[0]!, "double")}); return _a; }()`, cpp: `rif::Arr<${el}>*` };
        }
      }
    }
    // `new (this.constructor as ...)(palette)` in MeshCore: every builder in C++ is the seam's MeshBuilder
    let inner: ts.Expression = callee;
    while (ts.isParenthesizedExpression(inner) || ts.isAsExpression(inner)) inner = inner.expression;
    const cls = this.classStack[this.classStack.length - 1];
    if (ts.isPropertyAccessExpression(inner) && inner.expression.kind === ts.SyntaxKind.ThisKeyword && inner.name.text === "constructor" && cls && this.className(cls) === "MeshCore") {
      const args = (e.arguments ?? []).map((a) => this.expr(a).code);
      return { code: `static_cast<MeshCore*>(rif::construct<MeshBuilder>(${args.join(", ")}))`, cpp: "MeshCore*" };
    }
    return this.fail(e, "new of this");
  }

  // functions as values

  private lambda(fn: ts.ArrowFunction | ts.FunctionExpression | ts.FunctionDeclaration, ind: string, opts: { fixedParams?: string[]; ret?: string } = {}): Out {
    if (fn.typeParameters?.length) return this.fail(fn, "generic closure");
    const sig = this.checker.getSignatureFromDeclaration(fn)!;
    let ret = opts.ret ?? this.cpp(sig.getReturnType(), fn);
    if (ret === UNDEF) ret = "void";
    // a callback's parameters take what the runtime passes (the element's storage type)
    const { list, prologue } = this.params(fn, opts.fixedParams);
    const plist = list.map((p) => p.replace(/ = \{\}$/, ""));
    const inClass = this.classStack.length > 0;
    const capture = this.lambdaDepth === 0 && !inClass ? "[=]" : inClass ? "[=, this]" : "[=]";
    this.lambdaDepth++;
    const body = this.functionBody(fn.body!, ret, prologue, `${ind}  `);
    this.lambdaDepth--;
    const fnT = this.cpp(this.checker.getTypeAtLocation(fn), fn);
    return { code: `${capture}(${plist.join(", ")}) -> ${ret} ${body}`, cpp: fnT.startsWith("rif::Fn<") ? fnT : `rif::Fn<${ret}()>`, lambda: true };
  }

  // operators

  private binary(e: ts.BinaryExpression): Out {
    const op = e.operatorToken.kind;
    const K = ts.SyntaxKind;
    if (op === K.EqualsToken) {
      const l = this.skipParens(e.left);
      if (ts.isArrayLiteralExpression(l) || ts.isObjectLiteralExpression(l)) return this.fail(e, "destructuring assignment as a value");
      return this.assign(e.left, e.right);
    }
    if (op >= K.FirstCompoundAssignment && op <= K.LastCompoundAssignment) return this.compound(e);
    if (op === K.AmpersandAmpersandToken || op === K.BarBarToken) return this.logical(e);
    if (op === K.QuestionQuestionToken) return this.nullish(e);
    if (op === K.EqualsEqualsEqualsToken || op === K.ExclamationEqualsEqualsToken || op === K.EqualsEqualsToken || op === K.ExclamationEqualsToken) return this.equality(e);
    if (op === K.CommaToken) {
      const r = this.expr(e.right);
      return { ...r, code: `((void)(${this.exprStatement(e.left)}), ${r.code})` };
    }
    if (op === K.InKeyword) return this.inTest(e);
    if (op === K.InstanceOfKeyword) return this.fail(e, "instanceof");
    const l = this.expr(e.left);
    const r = this.expr(e.right);
    const both = this.effectful(e.left) && this.effectful(e.right);
    const lt = this.nonNull(l.cpp), rt = this.nonNull(r.cpp);
    const lc = this.exprTo(e.left, lt === "rif::Str" ? "rif::Str" : "double");
    const rc = this.exprTo(e.right, rt === "rif::Str" ? "rif::Str" : "double");
    const seq = (make: (a: string, b: string) => string, cpp: string): Out => {
      if (!both) return { code: make(lc, rc), cpp };
      return { code: `[&]() { auto _l = ${lc}; auto _r = ${rc}; return ${make("_l", "_r")}; }()`, cpp };
    };
    if (op === K.PlusToken && (lt === "rif::Str" || rt === "rif::Str")) {
      return seq((a, b) => `rif::cat(${a}, ${b})`, "rif::Str");
    }
    if ((op === K.LessThanToken || op === K.GreaterThanToken || op === K.LessThanEqualsToken || op === K.GreaterThanEqualsToken) && lt === "rif::Str" && rt === "rif::Str") {
      const o = e.operatorToken.getText();
      return seq((a, b) => `(${a} ${o} ${b})`, "bool");
    }
    if (lt === "rif::Str" || rt === "rif::Str") return this.fail(e, "string arithmetic");
    switch (op) {
      case K.PlusToken:
      case K.MinusToken:
      case K.AsteriskToken:
      case K.SlashToken:
        return seq((a, b) => `${a} ${e.operatorToken.getText()} ${b}`, "double");
      case K.LessThanToken:
      case K.GreaterThanToken:
      case K.LessThanEqualsToken:
      case K.GreaterThanEqualsToken:
        return seq((a, b) => `${a} ${e.operatorToken.getText()} ${b}`, "bool");
      case K.PercentToken:
        return seq((a, b) => `rif::mod(${a}, ${b})`, "double");
      case K.AsteriskAsteriskToken:
        return seq((a, b) => `rif::powJs(${a}, ${b})`, "double");
      case K.BarToken:
        return seq((a, b) => `rif::bitOr(${a}, ${b})`, "double");
      case K.AmpersandToken:
        return seq((a, b) => `rif::bitAnd(${a}, ${b})`, "double");
      case K.CaretToken:
        return seq((a, b) => `rif::bitXor(${a}, ${b})`, "double");
      case K.LessThanLessThanToken:
        return seq((a, b) => `rif::shl(${a}, ${b})`, "double");
      case K.GreaterThanGreaterThanToken:
        return seq((a, b) => `rif::sar(${a}, ${b})`, "double");
      case K.GreaterThanGreaterThanGreaterThanToken:
        return seq((a, b) => `rif::shr(${a}, ${b})`, "double");
    }
    return this.fail(e, `operator ${e.operatorToken.getText()}`);
  }

  /** `"k" in o`: a record's key; a struct's field, there when the type has it and it is set. */
  private inTest(e: ts.BinaryExpression): Out {
    const o = this.narrowed(e.right);
    const oc = this.nonNull(o.cpp);
    if (/^rif::(Rec|Map|Set)<.+>\*$/.test(oc)) return { code: `${o.code}->has(${this.exprTo(e.left, "rif::Str")})`, cpp: "bool" };
    const key = this.skipParens(e.left);
    const up = this.unionParts(oc);
    if (up && ts.isStringLiteral(key)) {
      const side = (c: string) => {
        const id = this.shapeId(c);
        if (id === null) return "false";
        const f = this.canon(id).fields.find((x) => x.name === key.text);
        return f ? "true" : "false";
      };
      return { code: `[&]() { auto _u = ${o.code}; return _u.isA() ? ${side(up[0])} : _u.isB() ? ${side(up[1])} : false; }()`, cpp: "bool" };
    }
    const sid = this.shapeId(oc);
    if (sid === null || !ts.isStringLiteral(key)) return this.fail(e, `in over ${oc}`);
    const f = this.canon(sid).fields.find((x) => x.name === key.text);
    if (!f) return { code: `((void)(${o.code}), false)`, cpp: "bool" };
    return { code: `!rif::isNullish(${o.code}->${f.cname})`, cpp: "bool" };
  }

  private compound(e: ts.BinaryExpression): Out {
    const K = ts.SyntaxKind;
    const op = e.operatorToken.kind;
    const lv = this.lvalue(e.left);
    if (op === K.QuestionQuestionEqualsToken || op === K.BarBarEqualsToken || op === K.AmpersandAmpersandEqualsToken) {
      if (lv.code.startsWith("@setter:") || lv.lambda) return this.fail(e, "logical assignment to this target");
      const nn = this.nonNull(lv.cpp);
      const v = this.exprTo(e.right, lv.cpp);
      const test = op === K.QuestionQuestionEqualsToken ? "rif::isNullish(_r)" : op === K.BarBarEqualsToken ? "!rif::truthy(_r)" : "rif::truthy(_r)";
      const rt = op === K.QuestionQuestionEqualsToken ? nn : lv.cpp;
      const back = rt === lv.cpp ? "_r" : this.coerce("_r", lv.cpp, rt, e);
      return { code: `[&]() -> ${rt} { auto& _r = ${lv.code}; if (${test}) _r = ${v}; return ${back}; }()`, cpp: rt };
    }
    if (lv.cpp === "rif::Str") {
      if (op !== K.PlusEqualsToken) return this.fail(e, "string compound assignment");
      return { code: `${lv.code} = rif::cat(${lv.code}, ${this.expr(e.right).code})`, cpp: "rif::Str" };
    }
    const r = this.exprTo(e.right, "double");
    const lc = this.coerce(lv.code, lv.cpp, "double", e);
    if (lv.cpp !== "double") return this.fail(e, `compound assignment to ${lv.cpp}`);
    switch (op) {
      case K.PlusEqualsToken:
      case K.MinusEqualsToken:
      case K.AsteriskEqualsToken:
      case K.SlashEqualsToken:
        return { code: `${lv.code} ${e.operatorToken.getText()} ${r}`, cpp: "double" };
      case K.PercentEqualsToken:
        return { code: `${lv.code} = rif::mod(${lc}, ${r})`, cpp: "double" };
      case K.BarEqualsToken:
        return { code: `${lv.code} = rif::bitOr(${lc}, ${r})`, cpp: "double" };
      case K.AmpersandEqualsToken:
        return { code: `${lv.code} = rif::bitAnd(${lc}, ${r})`, cpp: "double" };
      case K.CaretEqualsToken:
        return { code: `${lv.code} = rif::bitXor(${lc}, ${r})`, cpp: "double" };
      case K.LessThanLessThanEqualsToken:
        return { code: `${lv.code} = rif::shl(${lc}, ${r})`, cpp: "double" };
      case K.GreaterThanGreaterThanEqualsToken:
        return { code: `${lv.code} = rif::sar(${lc}, ${r})`, cpp: "double" };
      case K.GreaterThanGreaterThanGreaterThanEqualsToken:
        return { code: `${lv.code} = rif::shr(${lc}, ${r})`, cpp: "double" };
      case K.AsteriskAsteriskEqualsToken:
        return { code: `${lv.code} = rif::powJs(${lc}, ${r})`, cpp: "double" };
    }
    return this.fail(e, "compound assignment");
  }

  private logical(e: ts.BinaryExpression, want?: string): Out {
    const and = e.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken;
    const rt = want ? this.orType(e, want) : this.orType(e);
    if (rt === "bool") return { code: `(${this.cond(e.left)} ${and ? "&&" : "||"} ${this.cond(e.right)})`, cpp: "bool" };
    // a value: `a || b` is a when truthy, else b; `a && b` is b when a is truthy, else a
    const l = this.expr(e.left);
    if (this.tup(l.cpp) || this.htup(l.cpp)) return { code: this.tupleTest(e.left), cpp: rt };
    const t = this.tmp("l");
    const rv = this.exprTo(e.right, rt);
    if (and) {
      // the falsy left value converted to the result's type is only defined for nullable results
      return { code: `[&]() -> ${rt} { auto ${t} = ${l.code}; if (!rif::truthy(${t})) return rif::falsyAs<${rt}>(${t}); return ${rv}; }()`, cpp: rt };
    }
    const lv = this.coerce(t, l.cpp, rt, e.left);
    return { code: `[&]() -> ${rt} { auto ${t} = ${l.code}; if (rif::truthy(${t})) return ${lv}; return ${rv}; }()`, cpp: rt };
  }

  /** `cpp`, or null (and no error) where the type has no C++ form (an `any` inside). */
  private quietCpp(t: ts.Type, node?: ts.Node): string | null {
    const n = this.errors.length;
    const c = this.cpp(t, node);
    if (this.errors.length > n) {
      this.errors.length = n;
      for (const k of [...this.typeErrors]) if (!this.errors.includes(k)) this.typeErrors.delete(k);
      return null;
    }
    return c;
  }

  /** The type of `a ?? b` / `a || b`: the checker's, else (an `any` from `new Map()`) the left operand's. */
  private orType(e: ts.BinaryExpression, want?: string): string {
    if (want && want !== "auto" && want !== "void" && want !== UNDEF) return want;
    const own = this.quietCpp(this.checker.getTypeAtLocation(e), e);
    if (own !== null) return own;
    const l = this.quietCpp(this.checker.getNonNullableType(this.checker.getTypeAtLocation(e.left)), e.left);
    if (l !== null) return l;
    return this.cpp(this.checker.getTypeAtLocation(e), e);
  }

  private nullish(e: ts.BinaryExpression, want?: string): Out {
    const rt = this.orType(e, want);
    const l = this.presenceRead(e.left);
    if (this.tup(l.cpp) || this.htup(l.cpp)) return { code: this.tupleTest(e.left), cpp: rt };
    if (l.cpp === "double" || l.cpp === "bool") return this.neverNullish(e);
    const t = this.tmp("n");
    const inner = l.cpp.startsWith("rif::Opt<") ? `${t}.v` : t;
    const innerCpp = this.nonNull(l.cpp);
    const lv = this.coerce(inner, innerCpp, rt, e.left);
    const rv = this.exprTo(e.right, rt);
    if (!this.effectful(e.right) && /^[\w.:<>()\-+* ]+$/.test(rv) && rv.length < 60) {
      if (l.cpp.startsWith("rif::Opt<") && this.sameCpp(innerCpp, rt)) return { code: `rif::orElse(${l.code}, ${rv})`, cpp: rt };
    }
    return { code: `[&]() -> ${rt} { auto ${t} = ${l.code}; if (!rif::isNullish(${t})) return ${lv}; return ${rv}; }()`, cpp: rt };
  }

  /**
   * Whether an array pattern's element may lie past the array's end: its type takes undefined
   * (`[d0, d1, y0, y1, side]` over a union of 4- and 5-tuples), or it has a default. Read with
   * `rif::atOpt`: `rif::at` past the end reads a NaN, present, where JavaScript reads undefined.
   */
  private mayBeAbsent(el: ts.BindingElement): boolean {
    if (el.initializer) return true;
    const t = this.checker.getTypeAtLocation(el.name);
    return t.isUnion() ? t.types.some((x) => this.isUndefinedLike(x)) : this.isUndefinedLike(t);
  }

  /**
   * The read whose nullishness is tested (`EMBED[mat] ?? 0`, `t[k] === undefined`). TypeScript
   * types a record's or an array's element as present (`number`), but a missing key or an index
   * past the end is undefined; a C++ double or bool has no undefined, so such a read is made a
   * nullable one (`rif::get`, `rif::atOpt`), which tells absent from present.
   */
  private presenceRead(e: ts.Expression): Out {
    const x = this.skipParens(e);
    const prev = this.presenceNode;
    if (ts.isElementAccessExpression(x) || ts.isPropertyAccessExpression(x)) this.presenceNode = x;
    try {
      return this.expr(e);
    } finally {
      this.presenceNode = prev;
    }
  }

  /**
   * A null test of a value C++ holds as a plain number or boolean: its type says it is never
   * nullish, so in C++ the test is constant. In JavaScript it may not be: a `!` or a cast
   * (`bounds[i]!` of a `(number | null)[]`) dropped a null the value still carries.
   */
  private neverNullish(e: ts.Node): Out {
    return this.fail(e, "a null test of a value typed as never null or undefined: C++ holds it as a plain number or boolean, so the test is constant (a `!` or a cast hid the null: keep it in the type)");
  }

  private isUndefinedExpr(e: ts.Expression): boolean {
    e = this.skipParens(e);
    return e.kind === ts.SyntaxKind.NullKeyword || (ts.isIdentifier(e) && e.text === "undefined");
  }

  private equality(e: ts.BinaryExpression): Out {
    const K = ts.SyntaxKind;
    const neg = e.operatorToken.kind === K.ExclamationEqualsEqualsToken || e.operatorToken.kind === K.ExclamationEqualsToken;
    const l = this.skipParens(e.left), r = this.skipParens(e.right);
    // typeof x === "number"
    if (ts.isTypeOfExpression(l) && ts.isStringLiteral(r)) return this.typeofTest(l, r.text, neg);
    if (ts.isTypeOfExpression(r) && ts.isStringLiteral(l)) return this.typeofTest(r, l.text, neg);
    if (this.isUndefinedExpr(r) || this.isUndefinedExpr(l)) {
      const other = this.isUndefinedExpr(r) ? l : r;
      const strict = e.operatorToken.kind === K.EqualsEqualsEqualsToken || e.operatorToken.kind === K.ExclamationEqualsEqualsToken;
      if (strict && !this.isUndefinedExpr(other)) {
        const t = this.checker.getTypeAtLocation(other);
        const parts = t.isUnion() ? t.types : [t];
        const has = (f: ts.TypeFlags) => parts.some((x) => x.flags & f);
        if (has(ts.TypeFlags.Null) && has(ts.TypeFlags.Undefined | ts.TypeFlags.Void))
          return this.fail(e, "a strict test against null or undefined of a value that may be either: C++ keeps one nullish state for both (use `== null`, or keep one of them out of the type)");
      }
      const x = this.presenceRead(other);
      if (x.cpp === UNDEF) return { code: neg ? "false" : "true", cpp: "bool" };
      if (x.cpp === "double" || x.cpp === "bool") return this.neverNullish(e);
      return { code: `${neg ? "!" : ""}rif::isNullish(${x.code})`, cpp: "bool" };
    }
    // an element read past the end is undefined, never equal to a value (`trucks[i] !== false`)
    const read = (x: ts.Expression): Out => (ts.isElementAccessExpression(x) ? this.presenceRead(x) : this.expr(x));
    const a = read(l), b = read(r);
    const at = this.nonNull(a.cpp), bt = this.nonNull(b.cpp);
    const op = neg ? "!=" : "==";
    const both = this.effectful(l) && this.effectful(r);
    // two optional values: absent equals absent only (`last.door === door`, an index or none)
    if (a.cpp.startsWith("rif::Opt<") && b.cpp.startsWith("rif::Opt<")) {
      const code = both ? `[&]() { auto _l = ${a.code}; auto _r = ${b.code}; return rif::optEq(_l, _r); }()` : `rif::optEq(${a.code}, ${b.code})`;
      return { code: neg ? `!${code}` : code, cpp: "bool" };
    }
    if (a.cpp.startsWith("rif::Opt<") && !b.cpp.startsWith("rif::Opt<")) return { code: `${neg ? "!" : ""}rif::optEq(${a.code}, ${this.exprTo(r, bt)})`, cpp: "bool" };
    if (b.cpp.startsWith("rif::Opt<") && !a.cpp.startsWith("rif::Opt<")) return { code: `${neg ? "!" : ""}rif::optEq(${b.code}, ${this.exprTo(l, at)})`, cpp: "bool" };
    // a union against a value (`b.top === false` of a string | false): equal when it holds that value
    if (this.unionParts(at) || this.unionParts(bt)) {
      const [u, x] = this.unionParts(at) ? [a.code, b.code] : [b.code, a.code];
      const code = both ? `[&]() { auto _l = ${a.code}; auto _r = ${b.code}; return rif::unionEq(${this.unionParts(at) ? "_l, _r" : "_r, _l"}); }()` : `rif::unionEq(${u}, ${x})`;
      return { code: neg ? `!${code}` : code, cpp: "bool" };
    }
    if (at === "rif::Str" || bt === "rif::Str") {
      if (at !== bt) return { code: neg ? "true" : "false", cpp: "bool" };
      return { code: `(${a.code} ${op} ${b.code})`, cpp: "bool" };
    }
    if (at === "double" || bt === "double" || at === "bool") {
      const lc = this.exprTo(l, at), rc = this.exprTo(r, at);
      if (both) return { code: `[&]() { auto _l = ${lc}; auto _r = ${rc}; return _l ${op} _r; }()`, cpp: "bool" };
      return { code: `(${lc} ${op} ${rc})`, cpp: "bool" };
    }
    if (this.tup(at) || this.tup(bt) || this.htup(at) || this.htup(bt)) return this.fail(e, "identity comparison of tuples (they are values in C++)");
    // pointers: identity
    return { code: `(${a.code} ${op} ${b.code})`, cpp: "bool" };
  }

  /**
   * Whether a union value holds a member `leaf` accepts. A member may be a union itself
   * (`string | LodBand[] | fn` is Union<Str, Union<Arr, Fn>>): the test goes down into it.
   */
  private unionTest(code: string, c: string, leaf: (c: string) => boolean): string {
    const up = this.unionParts(c);
    if (!up) return leaf(c) ? "true" : "false";
    const arm = (is: string, inner: string) => (inner === "true" ? is : inner === "false" ? "false" : `(${is} && ${inner})`);
    const a = arm(`(${code}).isA()`, this.unionTest(`(${code}).a`, up[0], leaf));
    const b = arm(`(${code}).isB()`, this.unionTest(`(${code}).b`, up[1], leaf));
    return a === "false" ? b : b === "false" ? a : `(${a} || ${b})`;
  }

  private typeofTest(t: ts.TypeOfExpression, kind: string, neg: boolean): Out {
    const x = this.expr(t.expression);
    const u = this.unionParts(x.cpp);
    const kindOf = (c: string) => (c === "double" ? "number" : c === "bool" ? "boolean" : c === "rif::Str" ? "string" : c.startsWith("rif::Fn<") ? "function" : c === UNDEF ? "undefined" : "object");
    if (u) {
      const test = this.unionTest(x.code, x.cpp, (c) => kindOf(c) === kind);
      return { code: neg ? `!${test}` : test, cpp: "bool" };
    }
    const k = kindOf(this.nonNull(x.cpp));
    if (x.cpp.startsWith("rif::Opt<")) {
      const test = kind === "undefined" ? `!(${x.code}).has` : kind === k ? `(${x.code}).has` : "false";
      return { code: neg ? `!(${test})` : test, cpp: "bool" };
    }
    const r = k === kind;
    return { code: String(neg ? !r : r), cpp: "bool" };
  }

  private prefix(e: ts.PrefixUnaryExpression): Out {
    const K = ts.SyntaxKind;
    switch (e.operator) {
      case K.ExclamationToken:
        return { code: `!${this.parenCond(e.operand)}`, cpp: "bool" };
      case K.MinusToken: {
        if (ts.isNumericLiteral(e.operand)) return { code: `(-${this.num(Number(e.operand.text))})`, cpp: "double" };
        return { code: `(-${this.exprTo(e.operand, "double")})`, cpp: "double" };
      }
      case K.PlusToken:
        return { code: `rif::toNumber(${this.expr(e.operand).code})`, cpp: "double" };
      case K.TildeToken:
        return { code: `rif::bitNot(${this.exprTo(e.operand, "double")})`, cpp: "double" };
      case K.PlusPlusToken:
      case K.MinusMinusToken: {
        const lv = this.lvalue(e.operand);
        return { code: `${e.operator === K.PlusPlusToken ? "++" : "--"}${lv.code}`, cpp: "double" };
      }
    }
    return this.fail(e, "prefix operator");
  }

  private parenCond(e: ts.Expression): string {
    const c = this.cond(e);
    return /^[\w:]+$/.test(c) ? c : `(${c})`;
  }

  private conditional(e: ts.ConditionalExpression): Out {
    let rt = this.cpp(this.checker.getTypeAtLocation(e), e);
    if (rt === UNDEF) rt = "rif::Opt<double>";
    const wrap = (x: ts.Expression) => {
      const o = this.expr(x);
      if (o.lambda && rt.startsWith("rif::Fn<")) return this.lambdaAs(o, rt);
      return this.exprTo(x, rt);
    };
    const keep = this.nativeIf(e);
    if (keep !== null) return { code: wrap(keep ? e.whenTrue : e.whenFalse), cpp: rt };
    return { code: `(${this.cond(e.condition)} ? ${wrap(e.whenTrue)} : ${wrap(e.whenFalse)})`, cpp: rt };
  }

  // literals

  private targetCpp(e: ts.Expression): string {
    const ctx = this.checker.getContextualType(e);
    const own = () => this.cpp(this.checker.getTypeAtLocation(e), e);
    if (ctx) {
      const nn = this.checker.getNonNullableType(ctx);
      if (!(nn.flags & (ts.TypeFlags.Any | ts.TypeFlags.Unknown | ts.TypeFlags.TypeParameter))) {
        // a binding pattern's implied type ([any, any]) gives no storage: the literal's own type does
        const c = this.quietCpp(nn, e);
        if (c === null || c.startsWith("rif::Union<")) return own();
        if (c !== UNDEF && c !== "void") return this.nonNull(c);
      }
    }
    return own();
  }

  private arrayLiteral(e: ts.ArrayLiteralExpression, target?: string): Out {
    const c = target ?? this.targetCpp(e);
    const ht = this.htup(c);
    if (ht) {
      if (e.elements.some(ts.isSpreadElement)) {
        // spreads of tuples: their elements in place, known by position
        const vals: string[] = [];
        const pre: string[] = [];
        for (const x of e.elements) {
          if (!ts.isSpreadElement(x)) {
            vals.push(this.exprTo(x, ht[vals.length] ?? "auto"));
            continue;
          }
          const sx = this.narrowed(x.expression);
          const st = this.tup(sx.cpp), sh = this.htup(sx.cpp);
          const sa = sx.cpp.match(/^rif::Arr<(.+)>\*$/);
          if (sa && x === e.elements[e.elements.length - 1] && ht.slice(vals.length).every((h) => h.startsWith("rif::Opt<"))) {
            // a trailing array spread into the optional tail (`[x, y, ...(s !== undefined ? [s] : [])]`)
            const t = this.tmp("sp");
            pre.push(`auto ${t} = ${sx.code};`);
            for (let k = 0; vals.length < ht.length; k++) {
              const h = ht[vals.length]!;
              vals.push(`(${t}->n > ${k} ? ${h}(${this.coerce(`${t}->d[${k}]`, sa[1]!, this.nonNull(h), x)}) : rif::undef<${h}>())`);
            }
            continue;
          }
          if (!st && !sh) return this.fail(x, `spread of ${sx.cpp} into a mixed tuple`);
          const t = this.tmp("sp");
          pre.push(`auto ${t} = ${sx.code};`);
          const n = st ? st.n : sh!.length;
          for (let k = 0; k < n; k++) vals.push(this.coerce(st ? `${t}.d[${k}]` : `rif::hget<${k}>(${t})`, st ? st.el : sh![k]!, ht[vals.length] ?? "auto", x));
        }
        if (vals.length > ht.length) return this.fail(e, `array literal as ${c}`);
        while (vals.length < ht.length) vals.push(`rif::undef<${ht[vals.length]}>()`);
        return { code: `[&]() { ${pre.join(" ")} return ${c}::of(${vals.join(", ")}); }()`, cpp: c };
      }
      if (e.elements.length > ht.length || e.elements.some((x) => x.kind === ts.SyntaxKind.OmittedExpression)) return this.fail(e, `array literal as ${c}`);
      const items = ht.map((tc, i) => (i < e.elements.length ? this.exprTo(e.elements[i]!, tc) : `rif::undef<${tc}>()`));
      return this.ordered(e.elements, items, (a) => `${c}::of(${a.join(", ")})`, c);
    }
    const tu = this.tup(c);
    if (tu) {
      if (e.elements.length !== tu.n || e.elements.some((x) => ts.isSpreadElement(x) || x.kind === ts.SyntaxKind.OmittedExpression)) {
        // a spread or a length the tuple type does not name: build the array, take the tuple
        const arr = this.arrayLiteral(e, `rif::Arr<${tu.el}>*`);
        return { code: `rif::toTup<${tu.n}>(${arr.code})`, cpp: c };
      }
      return { code: `${c}{{${e.elements.map((x) => this.exprTo(x, tu.el)).join(", ")}}}`, cpp: c };
    }
    const m = c.match(/^rif::Arr<(.+)>\*$/);
    if (!m) return this.fail(e, `array literal as ${c}`);
    const el = m[1]!;
    if (!e.elements.length) return { code: `rif::Arr<${el}>::make()`, cpp: c };
    if (e.elements.some((x) => x.kind === ts.SyntaxKind.OmittedExpression)) return this.fail(e, "array hole");
    if (!e.elements.some(ts.isSpreadElement)) {
      const items = e.elements.map((x) => this.exprTo(x, el));
      return { code: `rif::Arr<${el}>::of({${items.join(", ")}})`, cpp: c };
    }
    // spreads: build in order
    const a = this.tmp("arr");
    const parts = e.elements.map((x) => (ts.isSpreadElement(x) ? this.spreadInto(a, c, x.expression) : `rif::push(${a}, ${this.exprTo(x, el)});`));
    return { code: `[&]() { auto* ${a} = rif::Arr<${el}>::make(); ${parts.join(" ")} return ${a}; }()`, cpp: c };
  }

  private spreadInto(a: string, arrCpp: string, x: ts.Expression): string {
    const o = this.narrowed(x);
    if (/^rif::Set<.+>\*$/.test(o.cpp)) return `rif::pushAll(${a}, rif::setValues(${o.code}));`;
    if (/^rif::Map<.+>\*$/.test(o.cpp)) return `rif::pushAll(${a}, ${this.coerce(`rif::tableEntries(${o.code})`, `rif::Arr<rif::HTup<${o.cpp.match(/^rif::Map<(.+)>\*$/)![1]}>>*`, arrCpp, x)});`;
    const tu = this.tup(o.cpp);
    const el = arrCpp.match(/^rif::Arr<(.+)>\*$/)?.[1];
    if (tu && el && !this.sameCpp(tu.el, el)) {
      // a tuple of other element types: each element converted
      const t = this.tmp("t");
      return `{ auto ${t} = ${o.code}; ${Array.from({ length: tu.n }, (_, k) => `rif::push(${a}, ${this.coerce(`${t}.d[${k}]`, tu.el, el, x)});`).join(" ")} }`;
    }
    if (tu) return `rif::pushAll(${a}, ${o.code});`;
    if (o.cpp === "rif::Str") return `rif::pushAll(${a}, rif::chars(${o.code}));`;
    return `rif::pushAll(${a}, ${this.exprTo(x, arrCpp)});`;
  }

  private objectLiteral(e: ts.ObjectLiteralExpression, target?: string): Out {
    const c = target ?? this.targetCpp(e);
    const o = this.tmp("obj");
    const rec = c.match(/^rif::Rec<(.+)>\*$/);
    if (rec) {
      const v = rec[1]!;
      const lines: string[] = [];
      for (const p of e.properties) {
        if (ts.isSpreadAssignment(p)) {
          const inner = this.skipParens(p.expression);
          if (ts.isConditionalExpression(inner)) {
            const branch = (b: ts.Expression): string => {
              const bx = this.narrowed(b);
              const bb = this.skipParens(b);
              if (ts.isObjectLiteralExpression(bb) && !bb.properties.length) return "";
              return `{ auto _sv = ${bx.code}; ${this.assignInto(o, c, "_sv", this.nonNull(bx.cpp), b)} }`;
            };
            lines.push(`if (${this.cond(inner.condition)}) { ${branch(inner.whenTrue)} } else { ${branch(inner.whenFalse)} }`);
            continue;
          }
          const x = this.narrowed(p.expression);
          lines.push(`{ auto _sv = ${x.code}; ${this.assignInto(o, c, "_sv", this.nonNull(x.cpp), p)} }`);
          continue;
        }
        const key = this.propKey(p);
        if (key === null) {
          lines.push(this.fail(p, "record key").code + ";");
          continue;
        }
        lines.push(`${o}->set(${key}, ${this.propValue(p, v)});`);
      }
      return { code: `[&]() { auto* ${o} = ${c.replace(/\*$/, "")}::make(); ${lines.join(" ")} return ${o}; }()`, cpp: c };
    }
    const nmap = c.match(/^rif::Map<double, (.+)>\*$/);
    if (nmap) {
      const lines = e.properties.map((p) => {
        const n = p.name;
        if (n && ts.isComputedPropertyName(n) && ts.isPropertyAssignment(p)) {
          // `[-1]: ...`, `[k]: ...`
          return `${o}->set(${this.exprTo(n.expression, "double")}, ${this.propValue(p, nmap[1]!)});`;
        }
        if (!n || !(ts.isNumericLiteral(n) || ts.isStringLiteral(n) || ts.isIdentifier(n)) || !(ts.isPropertyAssignment(p) || ts.isShorthandPropertyAssignment(p))) return this.fail(p, "number-keyed record member").code + ";";
        return `${o}->set(${this.num(Number(n.text))}, ${this.propValue(p, nmap[1]!)});`;
      });
      return { code: `[&]() { auto* ${o} = ${c.replace(/\*$/, "")}::make(); ${lines.join(" ")} return ${o}; }()`, cpp: c };
    }
    const sid = this.shapeId(c);
    if (sid === null) return this.fail(e, `object literal as ${c}`);
    const shape = this.canon(sid);
    const lines: string[] = [];
    const field = (name: string, node: ts.Node) => {
      const f = shape.fields.find((x) => x.name === name);
      if (!f) this.fail(node, `no field ${name} in the literal's struct`);
      return f;
    };
    const assignSpread = (x: ts.Expression, top: ts.Expression = x): string => {
      const inner = this.skipParens(x);
      if (ts.isConditionalExpression(inner)) {
        const branch = (b: ts.Expression): string => {
          const bb = this.skipParens(b);
          if (ts.isObjectLiteralExpression(bb)) return bb.properties.map((p) => assignProp(p)).join(" ");
          return assignSpread(b, top);
        };
        return `if (${this.cond(inner.condition)}) { ${branch(inner.whenTrue)} } else { ${branch(inner.whenFalse)} }`;
      }
      if (ts.isObjectLiteralExpression(inner)) return inner.properties.map((p) => assignProp(p)).join(" ");
      // `...(a ?? b)`: each arm with its own fields. The pair's type is the narrower of the two
      // (`UnitEnd ?? { tip, setback }` is `{ tip, setback }`), and JavaScript copies every key a has
      if (ts.isBinaryExpression(inner) && inner.operatorToken.kind === ts.SyntaxKind.QuestionQuestionToken) {
        const l = this.expr(inner.left);
        const lt = this.tmp("n");
        return `{ auto ${lt} = ${l.code}; if (!rif::isNullish(${lt})) { ${spreadValue({ code: l.cpp.startsWith("rif::Opt<") ? `${lt}.v` : lt, cpp: l.cpp }, inner.left, top)} } else { ${assignSpread(inner.right, top)} } }`;
      }
      return spreadValue(this.expr(x), x, top);
    };
    const spreadValue = (s: Out, x: ts.Expression, top: ts.Expression): string => {
      const sc = this.nonNull(s.cpp);
      const ssid = this.shapeId(sc);
      const srec = sc.match(/^rif::Rec<(.+)>\*$/);
      if (srec) {
        // a record's keys that name fields of the struct
        const t = this.tmp("s");
        const copies = shape.fields.map((f) => `if (auto* _v = ${t}->get(${this.str(f.name)})) ${o}->${f.cname} = ${this.coerce("*_v", srec[1]!, f.cpp, x)};`);
        return `{ auto* ${t} = ${s.code}; if (${t}) { ${copies.join(" ")} } }`;
      }
      if (ssid === null) return this.fail(x, `spread of ${sc}`).code + ";";
      const t = this.tmp("s");
      // field by field even from the same struct: an absent optional field (a `Partial`'s,
      // null or an empty Opt) is not copied, as JavaScript copies only the keys an object has
      const src = this.canon(ssid);
      // a field a later property of the literal sets again is not copied (`{ ...opts, sash: opts.sash?.(box) }`)
      const at = e.properties.indexOf(top.parent as ts.ObjectLiteralElementLike);
      const later = new Set(at < 0 ? [] : e.properties.slice(at + 1).flatMap((q) => (!ts.isSpreadAssignment(q) && q.name && (ts.isIdentifier(q.name) || ts.isStringLiteral(q.name)) ? [q.name.text] : [])));
      const copies = src.fields.map((sf) => {
        const f = shape.fields.find((y) => y.name === sf.name);
        if (!f || later.has(sf.name)) return "";
        if (sf.cpp.startsWith("rif::Opt<")) return `if (${t}->${sf.cname}.has) ${o}->${f.cname} = ${this.coerce(`${t}->${sf.cname}.v`, this.nonNull(sf.cpp), f.cpp, x)};`;
        // an empty union (`endPantograph` a Partial leaves out) is absent too
        if (sf.cpp === "rif::Str" || sf.cpp.endsWith("*") || sf.cpp.startsWith("rif::Fn<") || this.unionParts(sf.cpp)) return `if (!rif::isNullish(${t}->${sf.cname})) ${o}->${f.cname} = ${this.coerce(`${t}->${sf.cname}`, sf.cpp, f.cpp, x)};`;
        return `${o}->${f.cname} = ${this.coerce(`${t}->${sf.cname}`, sf.cpp, f.cpp, x)};`;
      }).filter(Boolean);
      return `{ auto* ${t} = ${s.code}; if (${t}) { ${copies.join(" ")} } }`;
    };
    const assignProp = (p: ts.ObjectLiteralElementLike): string => {
      if (ts.isSpreadAssignment(p)) return assignSpread(p.expression);
      const name = p.name && (ts.isIdentifier(p.name) || ts.isStringLiteral(p.name)) ? p.name.text : null;
      if (!name) return this.fail(p, "computed key").code + ";";
      // `{ lowWell: undefined }` with nothing spread before it: an override meant to clear the key
      // where this object is spread, which C++ cannot tell from an absent key
      const bare = ts.isPropertyAssignment(p) ? this.skipParens(p.initializer) : null;
      if (bare && ts.isIdentifier(bare) && bare.text === "undefined" && ts.isObjectLiteralExpression(p.parent)
          && !p.parent.properties.slice(0, p.parent.properties.indexOf(p)).some((q) => ts.isSpreadAssignment(q)))
        return this.fail(p, "a key set to undefined in a literal with nothing spread before it: C++ holds it as absent, so a spread of the object would not clear the key (spread the base first, or say none with false)").code + ";";
      const f = field(name, p);
      if (!f) return "";
      return `${o}->${f.cname} = ${this.propValue(p, f.cpp)};`;
    };
    for (const p of e.properties) lines.push(assignProp(p));
    return { code: `[&]() { auto* ${o} = rif::make<${c.replace(/\*$/, "")}>(); ${lines.join(" ")} return ${o}; }()`, cpp: c };
  }

  private propKey(p: ts.ObjectLiteralElementLike): string | null {
    const n = p.name;
    if (!n) return null;
    if (ts.isIdentifier(n) || ts.isStringLiteral(n) || ts.isNumericLiteral(n)) return this.str(n.text);
    if (ts.isComputedPropertyName(n)) return this.exprTo(n.expression, "rif::Str");
    return null;
  }

  private propValue(p: ts.ObjectLiteralElementLike, cpp: string): string {
    if (ts.isPropertyAssignment(p)) {
      const x = this.skipParens(p.initializer);
      if ((ts.isArrowFunction(x) || ts.isFunctionExpression(x)) && cpp.startsWith("rif::Fn<")) return this.lambdaAs(this.lambda(x, ""), cpp);
      if ((ts.isArrowFunction(x) || ts.isFunctionExpression(x)) && cpp.startsWith("rif::Union<")) return this.exprTo(p.initializer, cpp);
      return this.exprTo(p.initializer, cpp);
    }
    if (ts.isShorthandPropertyAssignment(p)) return this.exprTo(p.name, cpp);
    if (ts.isMethodDeclaration(p)) {
      const l = this.lambda(p as unknown as ts.FunctionExpression, "");
      return cpp.startsWith("rif::Fn<") ? this.lambdaAs(l, cpp) : `${cpp}(${l.code})`;
    }
    return this.fail(p, "object member").code;
  }

  // statements of an expression

  private exprStatement(e: ts.Expression): string {
    e = this.skipParens(e);
    // `c ? f() : g()` as a statement: either call, whatever each returns
    if (ts.isConditionalExpression(e)) return `(${this.cond(e.condition)} ? (void)(${this.exprStatement(e.whenTrue)}) : (void)(${this.exprStatement(e.whenFalse)}))`;
    // destructuring assignment: [a, b] = [x, y]
    if (ts.isBinaryExpression(e) && e.operatorToken.kind === ts.SyntaxKind.EqualsToken && ts.isArrayLiteralExpression(this.skipParens(e.left))) {
      const targets = (this.skipParens(e.left) as ts.ArrayLiteralExpression).elements;
      const right = this.skipParens(e.right);
      if (ts.isArrayLiteralExpression(right) && right.elements.length === targets.length && !right.elements.some(ts.isSpreadElement)) {
        const temps = right.elements.map(() => this.tmp("da"));
        const lvs = targets.map((t) => this.lvalue(t as ts.Expression));
        const reads = right.elements.map((x, i) => `auto ${temps[i]} = ${this.exprTo(x, lvs[i]!.cpp)};`);
        const writes = lvs.map((lv, i) => `${lv.code} = ${temps[i]};`);
        return `{ ${reads.join(" ")} ${writes.join(" ")} }`.replace(/;$/, "");
      }
      const x = this.expr(right);
      const t = this.tmp("da");
      // `[o.min, o.max] = window(...)` of a function returning a tuple: element by element of its copy
      const tu = this.tup(x.cpp);
      if (tu && targets.length <= tu.n) {
        const writes = targets.map((tg, i) => {
          const lv = this.lvalue(tg as ts.Expression);
          return `${lv.code} = ${this.coerce(`${t}.d[${i}]`, tu.el, lv.cpp, tg)};`;
        });
        return `{ auto ${t} = ${x.code}; ${writes.join(" ")} }`;
      }
      const el = x.cpp.match(/^rif::Arr<(.+)>\*$/)?.[1];
      if (!el) return this.fail(e, "destructuring assignment").code;
      const writes = targets.map((tg, i) => {
        const lv = this.lvalue(tg as ts.Expression);
        return `${lv.code} = ${this.coerce(`rif::at(${t}, ${i})`, el, lv.cpp, tg)};`;
      });
      return `{ auto ${t} = ${x.code}; ${writes.join(" ")} }`;
    }
    // push with spreads, as statements in order
    if (ts.isCallExpression(e) && ts.isPropertyAccessExpression(e.expression) && e.expression.name.text === "push" && e.arguments.some(ts.isSpreadElement)) {
      const o = this.expr(e.expression.expression);
      const objCpp = this.nonNull(o.cpp);
      const el = objCpp.match(/^rif::Arr<(.+)>\*$/)?.[1];
      if (el) {
        const selfRef = e.arguments.some((a) => ts.isSpreadElement(a) && a.expression.getText() === e.expression.getText().replace(/\.push$/, ""));
        if (!selfRef) {
          const t = this.tmp("p");
          const parts = e.arguments.map((a) => (ts.isSpreadElement(a) ? this.spreadInto(t, objCpp, a.expression) : `rif::push(${t}, ${this.exprTo(a, el)});`));
          return `{ auto* ${t} = ${o.code}; ${parts.join(" ")} }`;
        }
      }
    }
    // `void x;` as a statement: evaluate x for its effects, discard its value
    if (ts.isVoidExpression(e)) return this.exprStatement(e.expression);
    const x = this.expr(e);
    // A statement whose value is all it has (a name, a member, a cast, a literal) is
    // discarded through `(void)(...)`: its C++ may start with a type and a `(`, and
    // `T(&ns::name);` is a declaration (the most vexing parse) that Clang refuses.
    if (this.hasStatementEffect(e)) return x.code;
    // `undefined` is written `{}`, which is no expression: there is nothing to evaluate
    if (x.code === "{}") return "(void)0";
    return x.code.startsWith("(void)") ? x.code : `(void)(${x.code})`;
  }

  // An expression a C++ statement keeps as it is: a call, a `new`, an assignment,
  // an increment or decrement, a `delete`, a comma (whose parts are statements too).
  private hasStatementEffect(e: ts.Expression): boolean {
    e = this.skipParens(e);
    if (ts.isCallExpression(e) || ts.isNewExpression(e) || ts.isDeleteExpression(e)) return true;
    if (ts.isPostfixUnaryExpression(e)) return true;
    if (ts.isPrefixUnaryExpression(e)) return e.operator === ts.SyntaxKind.PlusPlusToken || e.operator === ts.SyntaxKind.MinusMinusToken;
    if (ts.isBinaryExpression(e)) {
      const k = e.operatorToken.kind;
      return (k >= ts.SyntaxKind.FirstAssignment && k <= ts.SyntaxKind.LastAssignment) || k === ts.SyntaxKind.CommaToken
        || k === ts.SyntaxKind.AmpersandAmpersandToken || k === ts.SyntaxKind.BarBarToken || k === ts.SyntaxKind.QuestionQuestionToken;
    }
    return false;
  }
}
