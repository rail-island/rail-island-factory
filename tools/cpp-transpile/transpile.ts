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
}

export interface TranspileResult {
  /** The generated translation unit (one file: every module's code in its namespace). */
  source: string;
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
  round: "rif::jsRound", sign: "rif::jsSign", imul: "rif::imul", exp: "std::exp", log: "std::log", log2: "std::log2", log10: "std::log10",
  asin: "std::asin", acos: "std::acos", cbrt: "std::cbrt", fround: "rif::fround",
};
const MATH_CONST: Record<string, string> = {
  PI: "3.141592653589793", E: "2.718281828459045", SQRT2: "1.4142135623730951", SQRT1_2: "0.7071067811865476",
  LN2: "0.6931471805599453", LN10: "2.302585092994046", LOG2E: "1.4426950408889634", LOG10E: "0.4342944819032518",
};
const PURE_GLOBALS = new Set(["Math", "Number", "isFinite", "isNaN", "parseInt", "parseFloat", "String"]);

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
  private reachedMembers = new Set<ts.Node>();
  private reachedClasses = new Set<ts.ClassDeclaration>();

  // shapes
  private shapes: Shape[] = [];
  private shapeOfType = new Map<ts.Type, number>();
  private shapeNames = new Map<number, string>();
  private conversions = new Map<string, { from: number; to: number; name: string }>();

  // per-function state
  private boxed = new Set<ts.Symbol>();
  private lambdaLocals = new Set<ts.Symbol>();
  private retStack: string[] = [];
  private classStack: ts.ClassDeclaration[] = [];
  private lambdaDepth = 0;
  private tmpCount = 0;
  private localNames = new Map<ts.Symbol, string>();
  private pureFns = new Map<ts.Node, boolean>();
  private stats = { functions: 0, classes: 0, structs: 0, conversions: 0, lines: 0 };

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
    const sym = this.resolve(this.checker.getSymbolAtLocation(id));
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
    ts.forEachChild(node, (c) => this.walkReach(c));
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

  reach(entries: Entry[], members: MemberEntry[] = []): void {
    for (const e of entries) {
      const sf = this.sourceFile(e.source);
      const modSym = this.checker.getSymbolAtLocation(sf);
      for (const name of e.names) {
        const sym = this.resolve(modSym && this.checker.getExportsOfModule(modSym).find((s) => s.name === name));
        const d = sym?.declarations?.[0];
        const u = d && this.unitOf(d);
        if (!u) throw new TranspileError(`no top-level export ${name} in ${e.source}`);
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

  private className(c: ts.ClassDeclaration): string {
    return CppTranspiler.escape(c.name!.text);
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
    if (cpp === "double" || cpp === "bool" || this.tup(cpp)) return `rif::Opt<${cpp}>`;
    return cpp;
  }

  private nonNull(cpp: string): string {
    const m = cpp.match(/^rif::Opt<(.+)>$/);
    return m ? m[1]! : cpp;
  }

  /** A value tuple's element type and length, or null. */
  private tup(cpp: string): { el: string; n: number } | null {
    const m = cpp.match(/^rif::Tup<(.+), (\d+)>$/);
    return m ? { el: m[1]!, n: Number(m[2]) } : null;
  }

  private typeArgs(t: ts.Type): readonly ts.Type[] {
    return this.checker.getTypeArguments(t as ts.TypeReference);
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
      return `T_${t.symbol.name}`;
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
      const parts = [...new Set(rest.map((x) => this.cpp(x, node)))];
      let base: string;
      if (parts.length === 1) base = parts[0]!;
      else if (parts.every((p) => p === "bool")) base = "bool";
      else if (parts.length === 2) {
        const [a, b] = parts.includes("double") ? ["double", parts.find((p) => p !== "double")!] : (parts as [string, string]);
        base = `rif::Union<${a}, ${b}>`;
      } else if (rest.every((x) => x.flags & ts.TypeFlags.Object && !this.checker.isArrayType(x) && !this.checker.isTupleType(x) && !this.isFunctionType(x))) {
        base = this.shapeCpp(t, node, rest);
      } else {
        this.typeFail(node, `union ${this.checker.typeToString(t)}`);
        return "double";
      }
      return opt ? this.nullable(base) : base;
    }
    if (t.isIntersection()) return this.shapeCpp(t, node);
    if (t.flags & ts.TypeFlags.Object) {
      if (this.checker.isArrayType(t)) return `rif::Arr<${this.elementCpp(this.typeArgs(t)[0]!, node)}>*`;
      if (this.checker.isTupleType(t)) {
        const els = [...new Set(this.typeArgs(t).map((x) => this.elementCpp(x, node)))];
        const target = (t as ts.TupleTypeReference).target;
        const n = this.typeArgs(t).length;
        if (els.length === 1 && !target.hasRestElement && target.minLength === n && n >= 1 && n <= 16) return `rif::Tup<${els[0]}, ${n}>`;
        if (els.length === 1) return `rif::Arr<${els[0]}>*`;
        if (els.length === 0) return "rif::Arr<double>*";
        this.typeFail(node, `heterogeneous tuple ${this.checker.typeToString(t)}`);
        return "rif::Arr<double>*";
      }
      const lib = this.libName(t);
      if (lib === "Map" || lib === "ReadonlyMap") {
        const [k, v] = this.typeArgs(t);
        return `rif::Map<${this.cpp(k!, node)}, ${this.elementCpp(v!, node)}>*`;
      }
      if (lib === "Set" || lib === "ReadonlySet") return `rif::Set<${this.cpp(this.typeArgs(t)[0]!, node)}>*`;
      if (t.aliasSymbol?.name === "Record" || (t.aliasSymbol?.name === "Readonly" && t.aliasTypeArguments?.[0]?.aliasSymbol?.name === "Record")) {
        const r = t.aliasSymbol.name === "Record" ? t : t.aliasTypeArguments![0]!;
        const [k, v] = r.aliasTypeArguments!;
        if (!(k!.flags & (ts.TypeFlags.StringLike | ts.TypeFlags.Union))) this.typeFail(node, `record key ${this.checker.typeToString(k!)}`);
        return `rif::Rec<${this.elementCpp(v!, node)}>*`;
      }
      const sidx = this.checker.getIndexInfoOfType(t, ts.IndexKind.String);
      if (sidx && t.getProperties().length === 0) return `rif::Rec<${this.elementCpp(sidx.type, node)}>*`;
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
      return this.shapeCpp(t, node);
    }
    if (t.flags & ts.TypeFlags.Unknown) return "rif::Unit";
    if (t.flags & ts.TypeFlags.Any) {
      this.typeFail(node, "any");
      return "double";
    }
    this.typeFail(node, `type ${this.checker.typeToString(t)}`);
    return "double";
  }

  private typeErrors = new Set<string>();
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
    return this.cpp(t, node);
  }

  private fnCpp(sig: ts.Signature, node?: ts.Node): string {
    const params = sig.getParameters().map((p) => {
      const d = p.valueDeclaration;
      const pt = this.checker.getTypeOfSymbol(p);
      const c = this.cpp(pt, node);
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
    const shape: Shape = { id, fields: [], names: new Set(), key: "", canonical: id, hint: "" };
    this.shapes.push(shape);
    this.shapeOfType.set(t, id);
    const name = this.namedTypeName(t);
    if (name) shape.names.add(name);
    const props: Array<{ name: string; sym?: ts.Symbol; types?: ts.Type[]; optional: boolean }> = parts ? this.mergedProps(parts) : this.checker.getPropertiesOfType(t).map((p) => ({ name: p.name, sym: p, optional: !!(p.flags & ts.SymbolFlags.Optional) }));
    for (const p of props) {
      if (!/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(p.name)) {
        this.typeFail(node, `property name ${p.name}`);
        continue;
      }
      // getUnionType is the checker's own, not in the public typings
      const pt = p.types ? (this.checker as unknown as { getUnionType(types: ts.Type[]): ts.Type }).getUnionType(p.types) : this.checker.getTypeOfSymbol(p.sym!);
      let c = this.cpp(pt, node);
      if (c === UNDEF) c = "rif::Opt<double>";
      if (p.optional) c = this.nullable(c);
      shape.fields.push({ name: p.name, cname: CppTranspiler.escape(p.name), cpp: c });
    }
    shape.key = shape.fields.map((f) => `${f.name}:${f.cpp}`).sort().join(";");
    const same = this.shapes.find((s) => s.id !== id && s.canonical === s.id && s.key === shape.key && s.key !== "");
    if (same) {
      shape.canonical = same.id;
      for (const n of shape.names) same.names.add(n);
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
    const fu = from.match(/^rif::Union<(.+), (.+)>$/);
    if (fu) {
      if (this.sameCpp(fu[1]!, to)) return `(${code}).a`;
      if (this.sameCpp(fu[2]!, to)) return `(${code}).b`;
    }
    const tu = to.match(/^rif::Union<(.+), (.+)>$/);
    if (tu) {
      if (this.sameCpp(tu[1]!, from) || this.sameCpp(tu[2]!, from)) return `${to}(${code})`;
      if (from.startsWith("rif::Fn<") && tu[2]!.startsWith("rif::Fn<")) return `${to}(${tu[2]}(${code}))`;
    }
    // shapes
    const fs = this.shapeId(from), tsId = this.shapeId(to);
    if (fs !== null && tsId !== null) return `${this.conversion(fs, tsId)}(${code})`;
    // a literal's struct as a record (a table written as an object literal)
    const tr = to.match(/^rif::Rec<(.+)>\*$/);
    if (fs !== null && tr) {
      const v = this.tmp("r");
      const sets = this.canon(fs).fields.map((f) => `${v}->set(${this.str(f.name)}, ${this.coerce(`_s->${f.cname}`, f.cpp, tr[1]!, node)});`);
      return `[&](auto* _s) { auto* ${v} = ${to.replace(/\*$/, "")}::make(); ${sets.join(" ")} return ${v}; }(${code})`;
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
    // arrays of convertible elements
    const fa = from.match(/^rif::Arr<(.+)>\*$/), ta = to.match(/^rif::Arr<(.+)>\*$/);
    if (fa && ta) {
      const v = this.tmp("v");
      return `rif::mapTo<${ta[1]}>(${code}, [](${fa[1]} ${v}) { return ${this.coerce(v, fa[1]!, ta[1]!, node)}; })`;
    }
    if (from.startsWith("rif::Fn<") && to.startsWith("rif::Fn<")) return `${to}(${code})`;
    if (from === "double" && to === "bool") return `rif::truthy(${code})`;
    if (from === "bool" && to === "double") return `double(${code})`;
    if (from === "rif::Opt<double>" && to === "bool") return `rif::truthy(${code})`;
    if (to.startsWith("T_") || from.startsWith("T_")) return code;
    if (node) this.fail(node, `conversion ${this.normalize(from)} -> ${this.normalize(to)}`);
    else this.errors.push(`?: conversion ${this.normalize(from)} -> ${this.normalize(to)}`);
    return code;
  }

  private conversion(from: number, to: number): string {
    const key = `${from}>${to}`;
    let c = this.conversions.get(key);
    if (!c) {
      c = { from, to, name: `conv_${from}_${to}` };
      this.conversions.set(key, c);
      // fields needing nested conversions register theirs now, while names may still be taken
      const fFields = this.canon(from).fields;
      for (const f of this.canon(to).fields) {
        const src = fFields.find((x) => x.name === f.name);
        if (src) this.coerce("x", src.cpp, f.cpp);
      }
    }
    return c.name;
  }

  private emitConversions(): string {
    const out: string[] = [];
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
          const read = `s->${src.cname}`;
          if (src.cpp.startsWith("rif::Opt<") && !f.cpp.startsWith("rif::Opt<")) return `  if (${read}.has) o->${f.cname} = ${this.coerce(`${read}.v`, this.nonNull(src.cpp), f.cpp)};`;
          return `  o->${f.cname} = ${this.coerce(read, src.cpp, f.cpp)};`;
        }).filter(Boolean);
        out.push(`inline @S${to.id}@* ${c.name}(@S${from.id}@* s) {\n  if (!s) return nullptr;\n  auto* o = rif::make<@S${to.id}@>();\n${lines.join("\n")}\n  return o;\n}`);
        this.stats.conversions++;
      }
    }
    return out.join("\n");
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
      ts.forEachChild(n, visit);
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
          ts.forEachChild(n, visit);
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
      ts.forEachChild(n, visit);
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
      ts.forEachChild(n, visit);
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
        ts.forEachChild(n, visit);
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
      ts.forEachChild(n, visit);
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
      ts.forEachChild(n, visit);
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

    const classes = this.classOrder();
    const classDefs: string[] = [];
    const methodDefs: string[] = [];
    for (const c of classes) {
      const { def, methods } = this.emitClass(c);
      classDefs.push(def);
      methodDefs.push(methods);
      this.stats.classes++;
    }

    const protos: string[] = [];
    const defs: string[] = [];
    const vars: string[] = [];
    const inits: string[] = [];
    const entryNames = new Map<string, string>();
    for (const file of modules) {
      const ns = this.moduleNs(file);
      const sf = this.program.getSourceFile(file)!;
      const modProtos: string[] = [];
      const modDefs: string[] = [];
      const modVars: string[] = [];
      const modInit: string[] = [];
      for (const st of sf.statements) {
        if (!this.reachedTop.has(st)) continue;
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
              this.fail(d, "module-level destructuring");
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
            modVars.push(`${c} ${name}{};`);
            if (d.initializer) modInit.push(`  ${name} = ${this.exprTo(d.initializer, c)};`);
            entryNames.set(`${path.relative(this.genDir, file)}:${d.name.text}`, `${ns}::${name}`);
          }
        }
      }
      if (modProtos.length) protos.push(`namespace ${ns} {\n${modProtos.join("\n")}\n}  // namespace ${ns}`);
      if (modVars.length) vars.push(`namespace ${ns} {\n${modVars.join("\n")}\n}  // namespace ${ns}`);
      if (modDefs.length) defs.push(`namespace ${ns} {\n\n${modDefs.join("\n\n")}\n\n}  // namespace ${ns}`);
      inits.push(`namespace ${ns} {\nvoid init() {\n${modInit.join("\n")}\n}\n}  // namespace ${ns}`);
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

    let src = `// Generated by tools/cpp-transpile from rail-island-factory's generator/ (docs/guide/cpp-transpiler.md).
// Do not edit: regenerate it. Modules: ${modules.map((f) => path.relative(this.genDir, f)).join(", ")}.
#include "rif/runtime.h"
#include "rif/model.h"

#if defined(__GNUC__) && !defined(__clang__)
#pragma GCC diagnostic ignored "-Wunused-variable"
#pragma GCC diagnostic ignored "-Wunused-parameter"
#pragma GCC diagnostic ignored "-Wunused-but-set-variable"
#pragma GCC diagnostic ignored "-Wshadow"
#elif defined(__clang__)
#pragma clang diagnostic ignored "-Wunused-variable"
#pragma clang diagnostic ignored "-Wunused-parameter"
#pragma clang diagnostic ignored "-Wunused-but-set-variable"
#pragma clang diagnostic ignored "-Wshadow"
#pragma clang diagnostic ignored "-Wunused-lambda-capture"
#elif defined(_MSC_VER)
#pragma warning(disable : 4100 4189 4456 4457 4458 4459)
#endif

namespace rif::gen {

${classDecls.join("\n")}
${structDecls.join("\n")}
struct MeshBuilder;

${structDefs.join("\n\n")}

${classDefs.join("\n\n")}

}  // namespace rif::gen

#include "rif/mesh_builder.h"

namespace rif::gen {

${protos.join("\n\n")}

${vars.join("\n\n")}

${conversions}

${methodDefs.join("\n\n")}

${defs.join("\n\n")}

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

}  // namespace rif::gen
`;
    src = src.replace(/@S(\d+)@/g, (_, id) => this.shapeNames.get(this.canon(Number(id)).id)!);
    this.stats.lines = src.split("\n").length;
    return { source: src, modules: modules.map((f) => path.relative(this.genDir, f)), stats: { ...this.stats }, entryNames };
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
    const t = this.checker.getTypeOfSymbolAtLocation(sym, node);
    const d = sym.valueDeclaration;
    let c = this.cpp(d ? this.checker.getTypeOfSymbol(sym) : t, node);
    if (c === UNDEF) c = "rif::Opt<double>";
    return c;
  }

  private typeParamsOf(decl: ts.SignatureDeclaration): string {
    const tps = decl.typeParameters ?? [];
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
      if (p.dotDotDotToken) {
        this.fail(p, "rest parameter");
        return;
      }
      const fx = fixed?.[i];
      if (fx && ts.isIdentifier(p.name) && !p.initializer && !this.boxed.has(this.checker.getSymbolAtLocation(p.name)!)) {
        list.push(`${fx === UNDEF ? "rif::Unit" : fx} ${CppTranspiler.escape(p.name.text)}`);
        return;
      }
      const pt = this.checker.getTypeAtLocation(p);
      const optional = !!(p.questionToken || p.initializer);
      let c = this.cpp(pt, p);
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
          const v = this.exprTo(p.initializer, this.nonNull(c));
          src = this.tmp("d");
          prologue.push(`auto ${src} = rif::isNullish(${arg}) ? ${v} : ${arg};`);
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
      const inner = body.statements.map((s) => this.stmt(s, `${ind}  `)).join("");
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

  private emitClass(c: ts.ClassDeclaration): { def: string; methods: string } {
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
    const baseDecl = base ? (this.reachedClasses.has(base) ? ` : ${this.className(base)}` : "") : "";
    return {
      def: `struct ${name}${baseDecl} {\n${fields.join("\n")}\n${decls.join("\n")}\n};`,
      methods: defs.join("\n\n"),
    };
  }

  private superCall(call: ts.CallExpression): string {
    const c = this.classStack[this.classStack.length - 1]!;
    const base = this.baseOf(c);
    if (!base) return this.fail(call, "super without a base").code;
    const ctor = base.members.find(ts.isConstructorDeclaration);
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
    if (ts.isEmptyStatement(s)) return "";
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
    const src = this.skipParens(s.expression);
    const iterT = this.checker.getTypeAtLocation(src);
    // a literal list: a braced list in C++
    const x = this.narrowed(src);
    const elemCpp = this.iterElement(x.cpp, s.expression);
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
        const x = this.narrowed(d.initializer);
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
      else ts.forEachChild(x, visit);
    };
    visit(n);
    return found;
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
        const dv = this.exprTo(el.initializer, c);
        v = readCpp.startsWith("rif::Opt<") ? `(${read}.has ? ${this.coerce(`${read}.v`, this.nonNull(readCpp), c, el)} : ${dv})` : `(rif::isNullish(${read}) ? ${dv} : ${this.coerce(read, readCpp, c, el)})`;
      }
      const name = CppTranspiler.escape(el.name.text);
      out.push(this.boxed.has(sym) ? `auto* ${name} = rif::box<${c}>(${v});` : `${c} ${name} = ${v};`);
    };
    if (ts.isArrayBindingPattern(pattern)) {
      const m = srcCpp.match(/^rif::Arr<(.+)>\*$/);
      const tu = this.tup(srcCpp);
      if (!m && !tu) {
        this.fail(pattern, `array pattern over ${srcCpp}`);
        return out;
      }
      pattern.elements.forEach((el, i) => {
        if (ts.isOmittedExpression(el)) return;
        if (tu) bind(el, i < tu.n ? `${src}.d[${i}]` : `rif::undef<${tu.el}>()`, tu.el);
        else bind(el, `rif::at(${src}, ${i})`, m![1]!);
      });
    } else if (ts.isObjectBindingPattern(pattern)) {
      for (const el of pattern.elements) {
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
    this.fail(node, `field ${name} of ${objCpp}`);
    return null;
  }

  // ---------------------------------------------------------------------------
  // Expressions

  private skipParens(e: ts.Expression): ts.Expression {
    while (ts.isParenthesizedExpression(e) || ts.isSatisfiesExpression(e) || (ts.isAsExpression(e) && ts.isTypeReferenceNode(e.type) && e.type.typeName.getText() === "const")) e = e.expression;
    return e;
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
    if (ts.isArrayLiteralExpression(lit) && /^rif::Arr<.+>\*$/.test(this.nonNull(to))) return this.arrayLiteral(lit, this.nonNull(to)).code;
    if (ts.isObjectLiteralExpression(lit) && (this.shapeId(this.nonNull(to)) !== null || /^rif::Rec<.+>\*$/.test(this.nonNull(to)))) return this.objectLiteral(lit, this.nonNull(to)).code;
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
    if (x.lambda && to.startsWith("rif::Fn<")) return `${to}(${code})`;
    if (x.lambda && to.startsWith("rif::Union<")) {
      const tu = to.match(/^rif::Union<(.+), (.+)>$/)!;
      return `${to}(${tu[2]}(${code}))`;
    }
    return this.coerce(code, from, to, e);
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
    return `rif::truthy(${x.code})`;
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
      case ts.SyntaxKind.ThisKeyword:
        return { code: "this", cpp: `${this.className(this.classStack[this.classStack.length - 1]!)}*` };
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
        const to = this.narrowedCpp(e);
        const x = this.expr(inner);
        if (to === UNDEF) return x;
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
    const sym0 = this.checker.getSymbolAtLocation(id);
    const sym = this.resolve(sym0);
    if (!sym) return this.fail(id, "unresolved identifier");
    const decl = sym.valueDeclaration ?? sym.declarations?.[0];
    if (!decl) return this.fail(id, "identifier without declaration");
    if (!this.inGenerator(decl)) {
      if (this.isSeam(decl)) return this.fail(id, "seam symbol as a value");
      return this.fail(id, `global ${text}`);
    }
    const unit = this.unitOf(decl);
    if (unit && (ts.isFunctionDeclaration(unit) || ts.isVariableStatement(unit))) {
      const ns = this.moduleNs(decl.getSourceFile().fileName);
      const name = `${ns}::${CppTranspiler.escape(sym.name)}`;
      const fn = ts.isFunctionDeclaration(decl) ? decl : this.functionNode(decl);
      if (fn) {
        // a module function as a value
        const t = this.checker.getTypeOfSymbol(sym);
        const fnT = this.fnCpp(t.getCallSignatures()[0]!, id);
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

  private fnParts(fnT: string): string[] {
    const m = fnT.match(/^rif::Fn<.+?\((.*)\)>$/);
    if (!m || !m[1]) return [];
    // split on top-level commas
    const out: string[] = [];
    let depth = 0, cur = "";
    for (const ch of m[1]) {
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
    const m = fnT.match(/^rif::Fn<(.+?)\(/);
    return m ? m[1]! : "void";
  }

  // property access

  private propertyAccess(e: ts.PropertyAccessExpression): Out {
    const name = e.name.text;
    const recv = e.expression;
    if (ts.isIdentifier(recv) && recv.text === "Math" && this.isGlobalId(recv)) {
      const c = MATH_CONST[name];
      return c ? { code: c, cpp: "double" } : this.fail(e, `Math.${name}`);
    }
    if (ts.isIdentifier(recv) && recv.text === "Number" && this.isGlobalId(recv)) {
      const c: Record<string, string> = { EPSILON: "rif::kEpsilon", MAX_VALUE: "std::numeric_limits<double>::max()", MIN_VALUE: "4.9406564584124654e-324", POSITIVE_INFINITY: "std::numeric_limits<double>::infinity()", NEGATIVE_INFINITY: "(-std::numeric_limits<double>::infinity())", MAX_SAFE_INTEGER: "9007199254740991.0", MIN_SAFE_INTEGER: "(-9007199254740991.0)" };
      return c[name] ? { code: c[name]!, cpp: "double" } : this.fail(e, `Number.${name}`);
    }
    if (e.expression.kind === ts.SyntaxKind.SuperKeyword) return this.fail(e, "super property");
    const o = this.narrowed(recv);
    const objCpp = this.nonNull(o.cpp);
    const optional = !!e.questionDotToken;
    const access = (obj: string): Out | null => {
      if (/^rif::Arr<.+>\*$/.test(objCpp)) {
        if (name === "length") return { code: `${obj}->length()`, cpp: "double" };
        return null;
      }
      const tu = this.tup(objCpp);
      if (tu) return name === "length" ? { code: this.num(tu.n), cpp: "double" } : null;
      if (objCpp === "rif::Str") return name === "length" ? { code: `${obj}.length()`, cpp: "double" } : null;
      if (/^rif::(Map|Set)<.+>\*$/.test(objCpp)) return name === "size" ? { code: `${obj}->size()`, cpp: "double" } : null;
      const rec = objCpp.match(/^rif::Rec<(.+)>\*$/);
      if (rec) {
        const t = this.checker.getTypeAtLocation(e);
        const nullableRead = !!(t.isUnion() && t.types.some((x) => this.isUndefinedLike(x)));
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
        // a class field
        const c = this.storageOfSymbol(sym!, e);
        return { code: `${obj}->${CppTranspiler.escape(name)}`, cpp: decl && ts.isPropertyDeclaration(decl) && decl.questionToken ? this.nullable(c) : c };
      }
      const f = this.fieldOf(objCpp, name, e, obj);
      return f;
    };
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

  private isGlobalId(id: ts.Identifier): boolean {
    const sym = this.checker.getSymbolAtLocation(id);
    const d = sym?.declarations?.[0];
    return !d || !this.inGenerator(d);
  }

  private elementAccess(e: ts.ElementAccessExpression): Out {
    const o = this.narrowed(e.expression);
    const objCpp = this.nonNull(o.cpp);
    const idx = e.argumentExpression;
    const t = this.checker.getTypeAtLocation(e);
    const nullableRead = !!(t.isUnion() && t.types.some((x) => this.isUndefinedLike(x)));
    const optional = !!e.questionDotToken;
    const read = (obj: string): Out | null => {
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
      return null;
    };
    if (optional) {
      const tt = this.tmp("o");
      const r = read(tt);
      if (!r) return this.fail(e, `element of ${objCpp}`);
      const rc = this.nullable(this.nonNull(r.cpp));
      return { code: `[&]() -> ${rc} { auto ${tt} = ${o.code}; if (rif::isNullish(${tt})) return {}; return ${this.coerce(r.code, r.cpp, rc, e)}; }()`, cpp: rc };
    }
    return read(o.code) ?? this.fail(e, `element of ${objCpp}`);
  }

  /** An assignable expression: code that names the place. */
  private lvalue(e: ts.Expression): Out {
    e = this.skipParens(e);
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
      const tu = this.tup(objCpp);
      if (tu) {
        const lit = ts.isNumericLiteral(e.argumentExpression) ? Number(e.argumentExpression.text) : null;
        if (lit !== null && Number.isInteger(lit) && lit < tu.n) return { code: `${o.code}.d[${lit}]`, cpp: tu.el };
        return { code: `rif::ref(${o.code}, ${this.exprTo(e.argumentExpression, "double")})`, cpp: tu.el };
      }
      const rec = objCpp.match(/^rif::Rec<(.+)>\*$/);
      if (rec) return { code: `rif::refRec(${o.code}, ${this.exprTo(e.argumentExpression, "rif::Str")})`, cpp: rec[1]! };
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
      const optional = !!callee.questionDotToken;
      if (optional) return this.fail(e, "optional method call");
      if (/^rif::Arr<.+>\*$/.test(objCpp)) return this.arrayCall(o.code, objCpp, name, e);
      const tu = this.tup(objCpp);
      if (tu) {
        if (["push", "pop", "shift", "splice", "sort", "reverse", "fill"].includes(name)) return this.fail(e, `tuple method ${name} (it changes the tuple)`);
        if (name === "map" && e.arguments.length === 1) {
          const rel = this.cpp(this.checker.getTypeAtLocation(e), e).match(/^rif::Arr<(.+)>\*$/)?.[1];
          const fnNode = this.skipParens(e.arguments[0]!);
          if (rel && (ts.isArrowFunction(fnNode) || ts.isFunctionExpression(fnNode))) {
            return { code: `rif::mapTup<${rel}>(${o.code}, ${this.lambda(fnNode, "", { fixedParams: [tu.el, "double"], ret: rel }).code})`, cpp: `rif::Tup<${rel}, ${tu.n}>` };
          }
        }
        return this.arrayCall(`rif::toArr(${o.code})`, `rif::Arr<${tu.el}>*`, name, e);
      }
      if (objCpp === "rif::Str") return this.stringCall(o.code, name, e);
      if (/^rif::(Map|Set|Rec)<.+>\*$/.test(objCpp)) return this.tableCall(o.code, objCpp, name, e);
      if (objCpp === "double") {
        if (name === "toFixed") return { code: `rif::toFixed(${o.code}, ${e.arguments[0] ? this.exprTo(e.arguments[0], "double") : "0.0"})`, cpp: "rif::Str" };
        if (name === "toString") return { code: `rif::toStr(${o.code})`, cpp: "rif::Str" };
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
        return this.ordered(e.arguments, args, (a) => `${o.code}->${CppTranspiler.escape(name)}${targs}(${a.join(", ")})`, this.callResult(e));
      }
      // a function-valued field
      return this.callValue(this.narrowed(callee), e);
    }
    if (ts.isIdentifier(callee)) {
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
    return this.callValue(this.narrowed(callee), e);
  }

  /** A call through a function value (a lambda or an Fn). */
  private callValue(f: Out, e: ts.CallExpression): Out {
    const fnT = this.nonNull(f.cpp);
    if (!fnT.startsWith("rif::Fn<")) return this.fail(e, `call of ${f.cpp}`);
    const params = this.fnParts(fnT);
    const args: string[] = [];
    e.arguments.forEach((a, i) => {
      if (ts.isSpreadElement(a)) {
        args.push(this.fail(a, "spread into a function value").code);
        return;
      }
      args.push(this.exprTo(a, params[i] ?? "auto"));
    });
    for (let i = e.arguments.length; i < params.length; i++) args.push(`rif::undef<${params[i]}>()`);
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
    const decls = args.map((a, i) => `auto&& ${temps[i]} = ${a};`).join(" ");
    return { code: `[&]() -> decltype(auto) { ${decls} return ${make(temps)}; }()`, cpp };
  }

  /** What a call returns, as stored: the declared return type with generics instantiated. */
  private callResult(e: ts.CallExpression): string {
    const sig = this.checker.getResolvedSignature(e);
    const decl = sig?.getDeclaration();
    if (decl && ts.isFunctionLike(decl) && (this.inGenerator(decl) || this.isSeam(decl))) {
      const declared = this.checker.getSignatureFromDeclaration(decl as ts.SignatureDeclaration);
      const tps = (decl as ts.SignatureDeclaration).typeParameters ?? [];
      if (declared && !tps.length) {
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
    for (const a of args) {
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
        const el = xt?.el ?? x.cpp.match(/^rif::Arr<(.+)>\*$/)?.[1] ?? "double";
        pre.push(`auto ${tv} = ${x.code};`);
        for (let k = 0; k < n; k++) {
          const p = decl.parameters[pi];
          out.push(this.coerce(xt ? `${tv}.d[${k}]` : `${tv}->d[${k}]`, el, p ? this.paramCpp(p, instParams[pi]) : el, a));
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
      out.push(this.exprTo(a, this.paramCpp(p, instParams[pi])));
      pi++;
    }
    // a spread tuple is taken into a temporary first; `ordered` puts it in front of the call
    if (pre.length && args.some((a) => !ts.isSpreadElement(a) && this.effectful(a)) && args.some((a) => ts.isSpreadElement(a) && this.effectful(a.expression))) this.fail(e, "a spread with effects beside other arguments with effects");
    this.pendingPre = pre;
    return out;
  }

  /** Declarations `argsFor` needs ahead of the call it built the arguments of (spread tuples). */
  private pendingPre: string[] = [];

  private paramCpp(p: ts.ParameterDeclaration, inst?: ts.Symbol): string {
    const t = inst ? this.checker.getTypeOfSymbol(inst) : this.checker.getTypeAtLocation(p);
    let c = this.cpp(t, p);
    if (c === UNDEF) c = "rif::Opt<double>";
    const optional = !!(p.questionToken || p.initializer);
    return optional ? this.nullable(this.nonNull(c)) : c;
  }

  private typeArgsOf(e: ts.CallExpression | ts.NewExpression, decl: ts.SignatureDeclaration): string {
    const tps = decl.typeParameters ?? [];
    if (!tps.length) return "";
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
    if (!tps.every((tp) => bound.has(tp.name.text))) {
      this.fail(e, "type arguments not inferred");
      return "";
    }
    return `<${tps.map((tp) => {
      const c = this.cpp(bound.get(tp.name.text)!, e);
      return c === UNDEF ? "void" : c;
    }).join(", ")}>`;
  }

  private args(e: ts.CallExpression, types: string[]): string[] {
    return e.arguments.map((a, i) => (ts.isSpreadElement(a) ? this.fail(a, "spread argument").code : this.exprTo(a, types[i] ?? types[types.length - 1] ?? "double")));
  }

  private globalFunction(name: string, e: ts.CallExpression): Out | null {
    const a0 = e.arguments[0];
    switch (name) {
      case "Number":
        return a0 ? { code: `rif::toNumber(${this.expr(a0).code})`, cpp: "double" } : { code: "0.0", cpp: "double" };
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
        if (args.some(ts.isSpreadElement)) return this.fail(e, "Math.min/max with spreads");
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
    if (ns === "Object") {
      const x = this.expr(args[0]!);
      const rec = this.nonNull(x.cpp).match(/^rif::Rec<(.+)>\*$/);
      if (name === "keys" && rec) return { code: `rif::keys(${x.code})`, cpp: "rif::Arr<rif::Str>*" };
      if (name === "values" && rec) return { code: `rif::values(${x.code})`, cpp: `rif::Arr<${rec[1]}>*` };
      return this.fail(e, `Object.${name}`);
    }
    if (ns === "Array") {
      if (name === "from") {
        const a0 = args[0]!;
        if (ts.isObjectLiteralExpression(a0) && a0.properties.length === 1 && a0.properties[0]!.name?.getText() === "length" && args[1]) {
          const len = this.exprTo((a0.properties[0] as ts.PropertyAssignment).initializer, "double");
          const fnNode = this.skipParens(args[1]);
          if (!ts.isArrowFunction(fnNode)) return this.fail(e, "Array.from with a non-arrow");
          const rc = this.cpp(this.checker.getTypeAtLocation(e), e);
          const el = rc.match(/^rif::Arr<(.+)>\*$/)?.[1] ?? "double";
          // (_, i) => ...: the element is undefined, the index is what the code reads
          const lam = this.lambda(fnNode, "", { fixedParams: [UNDEF, "double"], ret: el });
          return { code: `rif::arrayFrom(${len}, [&](double _i) { return ${lam.code}(rif::Unit{}, _i); })`, cpp: rc };
        }
        const x = this.expr(a0);
        if (/^rif::Set<.+>\*$/.test(x.cpp)) return { code: `rif::setValues(${x.code})`, cpp: x.cpp.replace("rif::Set<", "rif::Arr<") };
        if (/^rif::Arr<.+>\*$/.test(x.cpp) && !args[1]) return { code: `rif::slice(${x.code})`, cpp: x.cpp };
        return this.fail(e, "Array.from");
      }
      if (name === "isArray") return this.fail(e, "Array.isArray");
    }
    if (ns === "JSON" || ns === "console") return this.fail(e, `${ns}.${name}`);
    return null;
  }

  /** A spread's source for Math.min/max/hypot: a number tuple as it is, anything else as a number array. */
  private spreadSource(x: ts.Expression): string {
    const o = this.narrowed(x);
    const tu = this.tup(o.cpp);
    if (tu && tu.el === "double") return o.code;
    return this.exprTo(x, "rif::Arr<double>*");
  }

  private arrayCall(obj: string, objCpp: string, name: string, e: ts.CallExpression): Out {
    const el = objCpp.match(/^rif::Arr<(.+)>\*$/)![1]!;
    const args = e.arguments;
    const cb = (i: number, params: string[], ret?: string): string => {
      const a = args[i]!;
      const n = this.skipParens(a);
      if (ts.isArrowFunction(n) || ts.isFunctionExpression(n)) return this.lambda(n, "", { fixedParams: params, ret }).code;
      const x = this.expr(a);
      return x.code;
    };
    const resultCpp = () => {
      const r = this.cpp(this.checker.getTypeAtLocation(e), e);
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
        if (args.length !== 2) return this.fail(e, "splice with insertions");
        return { code: `rif::splice(${obj}, ${this.exprTo(args[0]!, "double")}, ${this.exprTo(args[1]!, "double")})`, cpp: objCpp };
      case "sort":
        if (!args.length) return { code: `rif::sortDefault(${obj})`, cpp: objCpp };
        return { code: `rif::sort(${obj}, ${cb(0, [el, el], "double")})`, cpp: objCpp };
      case "reverse":
        return { code: `rif::reverse(${obj})`, cpp: objCpp };
      case "concat":
        if (args.length !== 1) return this.fail(e, "concat of several");
        return { code: `rif::concat(${obj}, ${this.exprTo(args[0]!, objCpp)})`, cpp: objCpp };
      case "join":
        return { code: `rif::join(${obj}${args[0] ? `, ${this.exprTo(args[0], "rif::Str")}` : ""})`, cpp: "rif::Str" };
      case "fill":
        return { code: `rif::fill(${obj}, ${this.exprTo(args[0]!, el)})`, cpp: objCpp };
      case "entries":
      case "keys":
      case "values":
        return this.fail(e, `array ${name}`);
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
    }
    return this.fail(e, `string method ${name}`);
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
          if (args.length) return this.fail(e, "new Map with entries");
          return { code: `${t.replace(/\*$/, "")}::make()`, cpp: t };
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
    if (op === K.CommaToken) return this.fail(e, "comma operator");
    if (op === K.InstanceOfKeyword || op === K.InKeyword) return this.fail(e, "instanceof / in");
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

  private compound(e: ts.BinaryExpression): Out {
    const K = ts.SyntaxKind;
    const op = e.operatorToken.kind;
    const lv = this.lvalue(e.left);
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

  private logical(e: ts.BinaryExpression): Out {
    const and = e.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken;
    const rt = this.cpp(this.checker.getTypeAtLocation(e), e);
    if (rt === "bool") return { code: `(${this.cond(e.left)} ${and ? "&&" : "||"} ${this.cond(e.right)})`, cpp: "bool" };
    // a value: `a || b` is a when truthy, else b; `a && b` is b when a is truthy, else a
    const l = this.expr(e.left);
    const t = this.tmp("l");
    const lv = this.coerce(t, l.cpp, rt, e.left);
    const rv = this.exprTo(e.right, rt);
    if (and) {
      // the falsy left value converted to the result's type is only defined for nullable results
      return { code: `[&]() -> ${rt} { auto ${t} = ${l.code}; if (!rif::truthy(${t})) return rif::falsyAs<${rt}>(${t}); return ${rv}; }()`, cpp: rt };
    }
    return { code: `[&]() -> ${rt} { auto ${t} = ${l.code}; if (rif::truthy(${t})) return ${lv}; return ${rv}; }()`, cpp: rt };
  }

  private nullish(e: ts.BinaryExpression): Out {
    const rt = this.cpp(this.checker.getTypeAtLocation(e), e);
    const l = this.expr(e.left);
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
      const x = this.expr(this.isUndefinedExpr(r) ? l : r);
      if (x.cpp === UNDEF) return { code: neg ? "false" : "true", cpp: "bool" };
      return { code: `${neg ? "!" : ""}rif::isNullish(${x.code})`, cpp: "bool" };
    }
    const a = this.expr(l), b = this.expr(r);
    const at = this.nonNull(a.cpp), bt = this.nonNull(b.cpp);
    const op = neg ? "!=" : "==";
    const both = this.effectful(l) && this.effectful(r);
    if (a.cpp.startsWith("rif::Opt<") && !b.cpp.startsWith("rif::Opt<")) return { code: `${neg ? "!" : ""}rif::optEq(${a.code}, ${this.exprTo(r, bt)})`, cpp: "bool" };
    if (b.cpp.startsWith("rif::Opt<") && !a.cpp.startsWith("rif::Opt<")) return { code: `${neg ? "!" : ""}rif::optEq(${b.code}, ${this.exprTo(l, at)})`, cpp: "bool" };
    if (at === "rif::Str" || bt === "rif::Str") {
      if (at !== bt) return { code: neg ? "true" : "false", cpp: "bool" };
      return { code: `(${a.code} ${op} ${b.code})`, cpp: "bool" };
    }
    if (at === "double" || bt === "double" || at === "bool") {
      const lc = this.exprTo(l, at), rc = this.exprTo(r, at);
      if (both) return { code: `[&]() { auto _l = ${lc}; auto _r = ${rc}; return _l ${op} _r; }()`, cpp: "bool" };
      return { code: `(${lc} ${op} ${rc})`, cpp: "bool" };
    }
    if (this.tup(at) || this.tup(bt)) return this.fail(e, "identity comparison of tuples (they are values in C++)");
    // pointers: identity
    return { code: `(${a.code} ${op} ${b.code})`, cpp: "bool" };
  }

  private typeofTest(t: ts.TypeOfExpression, kind: string, neg: boolean): Out {
    const x = this.expr(t.expression);
    const u = x.cpp.match(/^rif::Union<(.+), (.+)>$/);
    const kindOf = (c: string) => (c === "double" ? "number" : c === "bool" ? "boolean" : c === "rif::Str" ? "string" : c.startsWith("rif::Fn<") ? "function" : c === UNDEF ? "undefined" : "object");
    if (u) {
      const ka = kindOf(u[1]!), kb = kindOf(u[2]!);
      const test = ka === kind ? `(${x.code}).isA()` : kb === kind ? `(${x.code}).isB()` : "false";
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
      if (o.lambda && rt.startsWith("rif::Fn<")) return `${rt}(${o.code})`;
      return this.exprTo(x, rt);
    };
    return { code: `(${this.cond(e.condition)} ? ${wrap(e.whenTrue)} : ${wrap(e.whenFalse)})`, cpp: rt };
  }

  // literals

  private targetCpp(e: ts.Expression): string {
    const ctx = this.checker.getContextualType(e);
    const own = () => this.cpp(this.checker.getTypeAtLocation(e), e);
    if (ctx) {
      const nn = this.checker.getNonNullableType(ctx);
      if (!(nn.flags & (ts.TypeFlags.Any | ts.TypeFlags.Unknown | ts.TypeFlags.TypeParameter))) {
        const c = this.cpp(nn, e);
        if (c.startsWith("rif::Union<")) return own();
        if (c !== UNDEF && c !== "void") return this.nonNull(c);
      }
    }
    return own();
  }

  private arrayLiteral(e: ts.ArrayLiteralExpression, target?: string): Out {
    const c = target ?? this.targetCpp(e);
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
    if (this.tup(o.cpp)) return `rif::pushAll(${a}, ${o.code});`;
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
          const x = this.expr(p.expression);
          if (!/^rif::Rec<.+>\*$/.test(this.nonNull(x.cpp))) {
            lines.push(this.fail(p, `spread of ${x.cpp} into a record`).code + ";");
            continue;
          }
          lines.push(`rif::assignRec(${o}, ${x.code});`);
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
    const sid = this.shapeId(c);
    if (sid === null) return this.fail(e, `object literal as ${c}`);
    const shape = this.canon(sid);
    const lines: string[] = [];
    const field = (name: string, node: ts.Node) => {
      const f = shape.fields.find((x) => x.name === name);
      if (!f) this.fail(node, `no field ${name} in the literal's struct`);
      return f;
    };
    const assignSpread = (x: ts.Expression): string => {
      const inner = this.skipParens(x);
      if (ts.isConditionalExpression(inner)) {
        const branch = (b: ts.Expression): string => {
          const bb = this.skipParens(b);
          if (ts.isObjectLiteralExpression(bb)) return bb.properties.map((p) => assignProp(p)).join(" ");
          return assignSpread(b);
        };
        return `if (${this.cond(inner.condition)}) { ${branch(inner.whenTrue)} } else { ${branch(inner.whenFalse)} }`;
      }
      if (ts.isObjectLiteralExpression(inner)) return inner.properties.map((p) => assignProp(p)).join(" ");
      const s = this.expr(x);
      const sc = this.nonNull(s.cpp);
      const ssid = this.shapeId(sc);
      if (ssid === null) return this.fail(x, `spread of ${sc}`).code + ";";
      const t = this.tmp("s");
      if (ssid === shape.id) return `{ auto* ${t} = ${s.code}; if (${t}) *${o} = *${t}; }`;
      const src = this.canon(ssid);
      const copies = src.fields.map((sf) => {
        const f = shape.fields.find((y) => y.name === sf.name);
        if (!f) return "";
        if (sf.cpp.startsWith("rif::Opt<")) return `if (${t}->${sf.cname}.has) ${o}->${f.cname} = ${this.coerce(`${t}->${sf.cname}.v`, this.nonNull(sf.cpp), f.cpp)};`;
        if (sf.cpp === "rif::Str" || sf.cpp.endsWith("*") || sf.cpp.startsWith("rif::Fn<")) return `if (!rif::isNullish(${t}->${sf.cname})) ${o}->${f.cname} = ${this.coerce(`${t}->${sf.cname}`, sf.cpp, f.cpp)};`;
        return `${o}->${f.cname} = ${this.coerce(`${t}->${sf.cname}`, sf.cpp, f.cpp)};`;
      }).filter(Boolean);
      return `{ auto* ${t} = ${s.code}; if (${t}) { ${copies.join(" ")} } }`;
    };
    const assignProp = (p: ts.ObjectLiteralElementLike): string => {
      if (ts.isSpreadAssignment(p)) return assignSpread(p.expression);
      const name = p.name && (ts.isIdentifier(p.name) || ts.isStringLiteral(p.name)) ? p.name.text : null;
      if (!name) return this.fail(p, "computed key").code + ";";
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
      if ((ts.isArrowFunction(x) || ts.isFunctionExpression(x)) && cpp.startsWith("rif::Fn<")) return `${cpp}(${this.lambda(x, "").code})`;
      if ((ts.isArrowFunction(x) || ts.isFunctionExpression(x)) && cpp.startsWith("rif::Union<")) return this.exprTo(p.initializer, cpp);
      return this.exprTo(p.initializer, cpp);
    }
    if (ts.isShorthandPropertyAssignment(p)) return this.exprTo(p.name, cpp);
    if (ts.isMethodDeclaration(p)) return `${cpp}(${this.lambda(p as unknown as ts.FunctionExpression, "").code})`;
    return this.fail(p, "object member").code;
  }

  // statements of an expression

  private exprStatement(e: ts.Expression): string {
    e = this.skipParens(e);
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
    const x = this.expr(e);
    return x.code;
  }
}
