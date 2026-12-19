import { Ast, parse, Problem } from "./parser";
export const limits = {
  steps: 3000,
  depth: 50,
  memory: 32,
  output: 16000,
  time: 3000,
};
export type Limits = typeof limits;
export type Patch = { step: number; address: number; value: string };
type Cell = {
  type: string;
  value?: number | string;
  children?: Cell[];
  names?: string[];
  address?: number;
  fixed?: boolean;
  dead?: boolean;
  parent?: Cell;
  index?: number;
  path?: string;
};
type Scope = { frame: number; vars: Map<string, Cell> };
export type Variable = {
  name: string;
  type: string;
  value: string;
  address: number;
  scope: string;
  frame: number;
  ref: boolean;
  items?: string[][];
  addresses?: number[][];
  editable: boolean;
};
export type Frame = { id: number; name: string; args: string; line: number };
export type Step = {
  line: number;
  statement: string;
  kind: string;
  before: Variable[];
  after: Variable[];
  stack: Frame[];
  loops: number[];
  loopIds: number[];
  condition?: boolean;
  output: string;
  input: string;
  events: { path: string; action: string }[];
  detail: string;
  scope: number;
};
export type Result = {
  steps: Step[];
  output: string;
  files: Record<string, string>;
  stats: Record<string, number>;
  error?: { line: number; message: string };
};
export type RequestData = {
  code: string;
  input?: string;
  config?: Limits;
  patch?: Patch;
};
const addr = (n: number) => "0x" + n.toString(16).toUpperCase();
const real = (t: string) => t === "double" || t === "float";
const val = (value: number | string, type = "int"): Cell => ({ type, value });
const decode = (s: string) =>
  s.slice(1, -1).replace(/\\(.)/g, (_, x) => {
    const escapes: Record<string, string> = {
      n: "\n",
      t: "\t",
      r: "\r",
      "0": "\0",
      "\\": "\\",
      "'": "'",
      '"': '"',
    };
    if (!(x in escapes)) throw Error("Unsupported escape");
    return escapes[x];
  });
export function run({
  code,
  input = "",
  config = limits,
  patch,
}: RequestData): Result {
  const start = Date.now(),
    steps: Step[] = [],
    stats = {
      statements: 0,
      iterations: 0,
      comparisons: 0,
      assignments: 0,
      depth: 0,
    },
    files = new Map<string, string>(),
    positions = new Map<number, number>();
  const stack: Frame[] = [],
    loops: number[] = [],
    loopIds: number[] = [],
    scopes: Scope[] = [{ frame: 0, vars: new Map() }],
    memory = new Map<number, Cell>(),
    heap = new Map<string, Cell>(),
    owners = new Map<number, string>(),
    functions: Ast[] = [],
    structs = new Map<string, Ast[]>();
  let line = 1,
    next = 4096,
    serial = 0,
    loopSerial = 0,
    output = "",
    consumed = "",
    events: Step["events"] = [],
    bytes = 0,
    detail = "",
    operations = 0;
  const lines = code.split("\n");
  const frame = () => stack.at(-1)?.id || 0;
  function fail(msg: string): never {
    throw new Problem(line, msg);
  }
  function guard() {
    if (Date.now() - start > config.time || ++operations > 500000)
      fail("Time or operation limit reached. Check loop conditions.");
    if (bytes > config.memory * 1048576)
      fail("Trace memory limit exceeded. Reduce array sizes or iterations.");
  }
  function alloc(type: string, path: string, fixed = false): Cell {
    guard();
    bytes += 160;
    if (memory.size > 20000) fail("Too many allocations");
    const c = { type, address: next, path, fixed };
    memory.set(next, c);
    next += 8;
    return c;
  }
  function enter() {
    scopes.push({ frame: frame(), vars: new Map() });
  }
  function retire(c: Cell) {
    c.dead = true;
    c.children?.forEach(retire);
  }
  function leave() {
    const s = scopes.pop()!;
    for (const [k, c] of s.vars)
      if (owners.get(c.address!) === s.frame + ":" + k) retire(c);
  }
  function bind(name: string, c: Cell, ref = false) {
    const s = scopes.at(-1)!;
    if (s.vars.has(name)) fail("Duplicate variable " + name);
    s.vars.set(name, c);
    if (!ref) owners.set(c.address!, s.frame + ":" + name);
  }
  function lookup(name: string) {
    for (let i = scopes.length - 1; i >= 0; i--) {
      const s = scopes[i];
      if (!s.frame || s.frame === frame()) {
        const c = s.vars.get(name);
        if (c) return c;
      }
    }
    if (["cin", "cout", "endl"].includes(name)) return val(name, name);
    return fail("Undefined variable " + name + ". Declare it before use.");
  }
  function show(c: Cell): string {
    if (c.children) {
      if (c.type === "char[]")
        return c.children
          .map((x) =>
            x.value === undefined ? "?" : String.fromCharCode(+x.value),
          )
          .join("")
          .split("\0")[0];
      return (
        "{" +
        c.children
          .map((x, i) => (c.names?.[i] ? c.names[i] + ": " : "") + show(x))
          .join(", ") +
        "}"
      );
    }
    if (c.value === undefined) return "—";
    if (c.type === "char") return String.fromCharCode(+c.value);
    if (c.type.endsWith("*")) return c.value ? addr(+c.value) : "nullptr";
    if (real(c.type)) return String(Number((+c.value).toPrecision(6)));
    return String(c.value);
  }
  function read(c: Cell) {
    if (c.dead) fail("Variable is out of scope");
    if (c.value === undefined)
      fail(
        c.children
          ? "Use an element or field here."
          : "Uninitialized variable " +
              (c.path || c.type) +
              ". Give it a value first.",
      );
    if (c.parent && events.length < 100)
      events.push({ path: c.path!, action: "read" });
    return c.value;
  }
  function num(c: Cell) {
    const v = read(c);
    if (typeof v !== "number") fail("Expected a numeric value");
    return v;
  }
  function copy(c: Cell) {
    return val(read(c), c.type);
  }
  function convert(c: Cell, type: string): Cell {
    if (type === "void") return val(0, "void");
    if (type === "string" && !["string", "char[]"].includes(c.type))
      fail("Use text to initialize a string");
    if (type === "string" && c.type === "char[]") return val(show(c), "string");
    if (type !== "void" && c.type === "void")
      fail("A void function has no value");
    if (type === c.type && typeof c.value === "string") return copy(c);
    if (type.endsWith("*") && c.type !== type && c.type !== "nullptr")
      fail("Pointer type mismatch");
    let n = num(c);
    if (type === "bool") n = +!!n;
    else if (!real(type)) n = Math.trunc(n);
    if (type === "float") n = Math.fround(n);
    if (
      !Number.isFinite(n) ||
      (!real(type) && !Number.isSafeInteger(n)) ||
      (type === "int" && Math.abs(n + 0.5) > 2147483647.5) ||
      (type === "char" && (n < 0 || n > 127))
    )
      fail("Number outside supported range for " + type);
    return val(n, type);
  }
  function write(c: Cell, v: Cell, init = false) {
    if (c.dead || !c.address || c.children || (!init && c.fixed))
      fail("Expected a writable variable. Check const and array types.");
    const value = convert(v, c.type).value!;
    if (typeof value === "string") {
      bytes += value.length * 2;
      if (value.length > 60000) fail("String too long");
    }
    c.value = value;
    stats.assignments++;
    if (c.parent) {
      if (c.parent.type === "string") {
        const s = String(c.parent.value);
        c.parent.value = s.slice(0, c.index) + show(c) + s.slice(c.index! + 1);
      }
      events.push({ path: c.path!, action: "write" });
    }
    return c;
  }
  function snapshot() {
    const vars: Variable[] = [];
    for (const s of [...scopes, { frame: -1, vars: heap }])
      for (const [name, c] of s.vars) {
        const rows =
          c.children &&
          (c.children[0]?.children
            ? c.children.map((r) => r.children!)
            : [c.children]);
        vars.push({
          name,
          type: c.type,
          address: c.address!,
          scope:
            s.frame === -1
              ? "Heap"
              : stack.find((x) => x.id === s.frame)?.name || "Global",
          frame: s.frame,
          ref: s.frame >= 0 && owners.get(c.address!) !== s.frame + ":" + name,
          value: show(c),
          items: rows?.map((r) => r.map(show)),
          addresses: rows?.map((r) => r.map((x) => x.address!)),
          editable:
            !c.fixed &&
            !c.children &&
            !c.type.endsWith("*") &&
            !c.type.endsWith("stream"),
        });
      }
    return vars;
  }
  function record(t: Ast, kind = t.op, description = "", condition?: boolean) {
    line = t.line;
    guard();
    if (steps.length >= config.steps)
      fail("Step limit reached. Check for an infinite loop.");
    if (patch?.step === steps.length) {
      const c = memory.get(patch.address);
      if (!c || c.dead) fail("Cannot edit this variable");
      write(
        c,
        c.type === "string"
          ? val(patch.value, "string")
          : val(
              c.type === "char"
                ? patch.value.charCodeAt(0)
                : Number(patch.value),
            ),
      );
      description += " • What if → " + show(c);
    }
    const after = snapshot(),
      statement = lines[line - 1]?.trim() || "";
    bytes +=
      JSON.stringify(after).length * 2 +
      output.length * 2 +
      statement.length * 2 +
      stack.length * 128 +
      400;
    guard();
    steps.push({
      line,
      statement,
      kind,
      detail: description || detail,
      before: steps.at(-1)?.after || [],
      after,
      stack: [...stack],
      scope: scopes.length - 1,
      loops: [...loops],
      loopIds: [...loopIds],
      output,
      input: consumed,
      condition,
      events,
    });
    stats.statements++;
    events = [];
    consumed = "";
    detail = "";
  }
  function calc(op: string, a: Cell, b: Cell): Cell {
    if (["==", "!=", "<", ">", "<=", ">="].includes(op)) {
      stats.comparisons++;
      const x = read(a),
        y = read(b);
      for (const c of [a, b])
        if (c.parent) events.push({ path: c.path!, action: "compare" });
      if (typeof x !== typeof y) fail("Incompatible comparison");
      detail = show(a) + " " + op + " " + show(b);
      return val(
        +(op === "=="
          ? x === y
          : op === "!="
            ? x !== y
            : op === "<"
              ? x < y
              : op === ">"
                ? x > y
                : op === "<="
                  ? x <= y
                  : x >= y),
        "bool",
      );
    }
    if (op === "+" && (a.type === "string" || b.type === "string")) {
      if (![a, b].every((c) => ["string", "char"].includes(c.type)))
        fail("Strings can only join text or characters");
      read(a);
      read(b);
      return val(show(a) + show(b), "string");
    }
    if (a.type.endsWith("*") || b.type.endsWith("*"))
      fail("Pointer arithmetic is unsupported");
    const x = num(a),
      y = num(b),
      type =
        ["double", "float", "long long"].find(
          (t) => a.type === t || b.type === t,
        ) || "int";
    if ((op === "/" || op === "%") && !y)
      fail("Division by zero. Check the divisor before dividing.");
    if (op === "%" && real(type)) fail("Use integers for modulus");
    const z =
      op === "+"
        ? x + y
        : op === "-"
          ? x - y
          : op === "*"
            ? x * y
            : op === "/"
              ? x / y
              : op === "%"
                ? x % y
                : fail("Unsupported operator " + op);
    const r = convert(val(z), type);
    detail = show(a) + " " + op + " " + show(b) + " = " + show(r);
    return r;
  }
  function extract(stream: Cell, target: Cell, whole = false) {
    const source =
      stream.type === "cin"
        ? input
        : (files.get(String(read(stream))) ?? fail("File not found"));
    if (
      !["cin", "ifstream"].includes(stream.type) ||
      (whole && target.type !== "string")
    )
      fail("Check input stream and target type");
    const key = stream.address || 0,
      p = positions.get(key) || 0,
      s = source.slice(p);
    if (!s) fail("Input exhausted. Add values in Input and run again.");
    const token = whole
      ? s.split("\n")[0]
      : (s
          .trimStart()
          .match(
            target.type === "char"
              ? /^./
              : target.type === "string"
                ? /^\S+/
                : real(target.type)
                  ? /^[+-]?\d+(\.\d+)?/
                  : /^[+-]?\d+/,
          )?.[0] ?? fail("Input does not match " + target.type));
    const length = whole
      ? Math.min(s.length, token.length + 1)
      : s.length - s.trimStart().length + token.length;
    consumed += s.slice(0, length);
    positions.set(key, p + length);
    write(
      target,
      target.type === "string"
        ? val(token, "string")
        : val(target.type === "char" ? token.charCodeAt(0) : Number(token)),
    );
    return stream;
  }
  function evaluate(n: Ast): Cell {
    guard();
    line = n.line;
    const { s, op, a } = n;
    if (op === "name") return lookup(s);
    if (op === "literal") {
      if (s[0] === '"') return val(decode(s), "string");
      if (s[0] === "'") return convert(val(decode(s).charCodeAt(0)), "char");
      if (s === "nullptr") return val(0, "nullptr");
      if (s === "true" || s === "false") return val(+(s === "true"), "bool");
      if (/^0\d/.test(s)) fail("Octal literals are unsupported");
      return convert(
        val(Number(s.replace(/LL$|f$/, ""))),
        s.endsWith("f")
          ? "float"
          : /[.eE]/.test(s)
            ? "double"
            : s.endsWith("LL") || Number(s) > 2147483647
              ? "long long"
              : "int",
      );
    }
    if (op === "cast") return convert(evaluate(a[0]), n.type!);
    if (op === "new") {
      if (
        !["int", "long long", "float", "double", "char", "bool"].includes(
          n.type!,
        )
      )
        fail("Only numeric scalar allocation is supported");
      const c = alloc(n.type!, "object" + next);
      heap.set(c.path!, c);
      if (a.length) write(c, evaluate(a[0]), true);
      return val(c.address!, c.type + "*");
    }
    if (op === "call") return call(n);
    if (op === "member") {
      const c = evaluate(a[0]);
      return (
        c.children?.[c.names?.indexOf(s) ?? -1] ?? fail("Unknown field " + s)
      );
    }
    if (op === "ternary") return evaluate(a[num(evaluate(a[0])) ? 1 : 2]);
    if (op === "binary" && ["=", "+=", "-=", "*=", "/=", "%="].includes(s)) {
      const b = copy(evaluate(a[1])),
        summary = detail,
        c = evaluate(a[0]),
        old = show(c);
      line = n.line;
      write(c, s === "=" ? b : calc(s[0], c, b));
      detail =
        (s === "=" ? summary : detail) +
        "  " +
        c.path +
        ": " +
        old +
        " → " +
        show(c);
      return c;
    }
    const c = evaluate(a[0]);
    line = n.line;
    if (op === "index") {
      const sub = evaluate(a[1]);
      if (real(sub.type)) fail("Index must be an integer");
      const i = num(sub);
      if (!Number.isInteger(i) || i < 0) fail("Array index out of bounds");
      if (c.type === "string") {
        const str = String(read(c));
        if (i >= str.length) fail("String index out of bounds");
        return {
          ...alloc("char", c.path + "[" + i + "]", c.fixed),
          value: str.charCodeAt(i),
          parent: c,
          index: i,
        };
      }
      return (
        c.children?.[i] ??
        fail("Array index out of bounds. Check index " + i + ".")
      );
    }
    if (op === "post" || op === "prefix") {
      if (s === "&") {
        if (c.fixed) fail("Pointers to const data are unsupported");
        if (!c.address) fail("Expected a variable");
        return val(c.address, c.type + "*");
      }
      if (s === "*") {
        const r = memory.get(num(c));
        if (!c.type.endsWith("*") || !r || r.dead) fail("Invalid pointer");
        return r;
      }
      if (s === "!") return val(+!num(c), "bool");
      if (s === "-" || s === "+") return calc(s, val(0), c);
      if (c.type === "bool") fail("Cannot increment a bool");
      const old = copy(c);
      write(c, calc(s[0], c, val(1)));
      return op === "post" ? old : c;
    }
    if (s === "&&" || s === "||")
      return val(
        +(s === "&&"
          ? !!num(c) && !!num(evaluate(a[1]))
          : !!num(c) || !!num(evaluate(a[1]))),
        "bool",
      );
    const b = evaluate(a[1]);
    line = n.line;
    if (s === "<<" && (c.type === "cout" || c.type === "ofstream")) {
      if (b.type !== "char[]") read(b);
      if (b.type === "void") fail("A void function cannot be printed");
      const text = b.type === "endl" ? "\n" : show(b);
      if (c.type === "cout") output += text;
      else {
        const key = String(read(c));
        files.set(key, (files.get(key) || "") + text);
        bytes += text.length * 2;
      }
      if (output.length > config.output) fail("Console output limit exceeded");
      return c;
    }
    if (s === ">>" && ["cin", "ifstream"].includes(c.type))
      return extract(c, b);
    return calc(s, c, b);
  }

  function call(n: Ast): Cell {
    const [fn, ...args] = n.a,
      name = fn.s,
      c = fn.op === "member" ? evaluate(fn.a[0]) : null,
      values = args.map(evaluate);
    line = n.line;
    const arity = (min: number, max = min) => {
      if (values.length < min || values.length > max)
        fail("Invalid arguments for " + name);
    };
    if (c) {
      if (c.type.endsWith("stream") && name === "close") {
        arity(0);
        c.value = undefined;
        return val(0, "void");
      }
      if (c.type !== "string") fail("Unsupported method " + name);
      const s = String(read(c));
      if (name === "size" || name === "length") {
        arity(0);
        return val(s.length);
      }
      if (name === "append") {
        arity(1);
        return write(c, calc("+", c, values[0]));
      }
      if (name === "find") {
        arity(1, 2);
        return val(s.indexOf(show(values[0]), values[1] ? num(values[1]) : 0));
      }
      if (name === "substr" || name === "erase") {
        arity(0, 2);
        const i = values[0] ? num(values[0]) : 0,
          j = values[1] ? i + num(values[1]) : s.length;
        if (i < 0 || i > s.length) fail("String position out of bounds");
        return name === "substr"
          ? val(s.slice(i, j), "string")
          : write(c, val(s.slice(0, i) + s.slice(j), "string"));
      }
      fail("Unsupported method " + name);
    }
    if (name === "getline") {
      arity(2);
      return extract(values[0], values[1], true);
    }
    if (name === "swap") {
      arity(2);
      const old = copy(values[0]);
      write(values[0], values[1]);
      write(values[1], old);
      for (const c of values)
        if (c.parent) events.push({ path: c.path!, action: "swap" });
      detail = values.map((c) => c.path).join(" ↔ ");
      return val(0, "void");
    }
    const maths: Record<string, (...args: number[]) => number> = {
      abs: Math.abs,
      sqrt: Math.sqrt,
      pow: Math.pow,
      floor: Math.floor,
      ceil: Math.ceil,
      round: (x) => Math.sign(x) * Math.round(Math.abs(x)),
      min: Math.min,
      max: Math.max,
      sin: Math.sin,
      cos: Math.cos,
      log: Math.log,
    };
    if (Object.hasOwn(maths, name)) {
      arity(["min", "max", "pow"].includes(name) ? 2 : 1);
      return convert(
        val(maths[name](...values.map(num))),
        ["min", "max", "abs"].includes(name) ? values[0].type : "double",
      );
    }
    const options = functions
      .filter((f) => f.s === name && f.a.length === values.length + 1)
      .map((f) => ({
        f,
        cost: values.reduce((sum, v, i) => {
          const p = f.a[i + 1];
          return (
            sum +
            (p.type === v.type
              ? 0
              : p.ref || [p.type, v.type].includes("string")
                ? Infinity
                : 1)
          );
        }, 0),
      }))
      .sort((a, b) => a.cost - b.cost);
    if (
      !options.length ||
      !Number.isFinite(options[0].cost) ||
      options[0].cost === options[1]?.cost
    )
      fail("Unknown function or invalid / ambiguous arguments for " + name);
    const f = options[0].f;
    if (stack.length >= config.depth)
      fail("Recursion depth limit reached. Check the base case.");
    stack.push({
      name,
      id: ++serial,
      args: values.map(show).join(", "),
      line: n.line,
    });
    stats.depth = Math.max(stats.depth, stack.length);
    enter();
    values.forEach((v, i) => {
      const p = f.a[i + 1];
      if (p.ref) {
        if (p.fixed) fail("Const reference parameters are not supported");
        if (!v.address || (v.fixed && !p.fixed))
          fail("Reference requires a compatible variable");
        bind(p.s, v, true);
      } else bind(p.s, write(alloc(p.type!, p.s, p.fixed), v, true));
    });
    record(f, "call", name + "(" + values.map(show).join(", ") + ")");
    const signal = sequence(f.a[0].a);
    if (signal && signal.kind !== "return") fail("Misplaced " + signal.kind);
    if (!signal?.result && f.type !== "void" && name !== "main")
      fail("Missing return value for " + name);
    const result = convert(signal?.result || val(0), f.type!);
    record(
      signal?.node || f,
      "return",
      f.type === "void" ? "void" : show(result),
    );
    leave();
    stack.pop();
    return result;
  }
  function declare(v: Ast) {
    line = v.line;
    if (v.type === "void") fail("A variable cannot have type void");
    const dims = v.a.filter((x) => x.op === "dim"),
      init = v.a[dims.length],
      ty = v.type!;
    if (v.ref) {
      if (v.fixed) fail("Const references are not supported");
      if (!init) fail("Reference needs an initializer");
      const c = evaluate(init);
      if (!c.address || c.type !== ty || (c.fixed && !v.fixed))
        fail("Incompatible reference");
      bind(v.s, c, true);
      return;
    }
    const sizes = dims.map((d) =>
      d.a.length ? num(evaluate(d.a[0])) : undefined,
    );
    if (sizes.length > 2) fail("Only 1D and 2D arrays supported");
    function build(
      path: string,
      type: string,
      depth: number,
      x?: Ast,
      zero = false,
    ): Cell {
      if (structs.has(type) && depth < sizes.length)
        fail("Arrays of structures are unsupported");
      const c = alloc(type + "[]".repeat(sizes.length - depth), path, v.fixed);
      if (depth < sizes.length) {
        let items = x?.a || [];
        if (x && x.op !== "list") {
          if (type !== "char" || x.s[0] !== '"')
            fail("Use braces for array initialization");
          items = Array.from(decode(x.s) + "\0", (ch) => ({
            ...x,
            s: String(ch.charCodeAt(0)),
          }));
        }
        const count = sizes[depth] ?? items.length;
        if (
          !Number.isInteger(count) ||
          count <= 0 ||
          count > 4096 ||
          items.length > count
        )
          fail("Invalid array size or too many elements");
        c.children = Array.from({ length: count }, (_, i) => {
          const child = build(
            path + "[" + i + "]",
            type,
            depth + 1,
            items[i],
            zero || !!x,
          );
          child.parent = c;
          child.index = i;
          return child;
        });
      } else if (structs.has(type)) {
        const fields = structs.get(type)!;
        if (
          (x && x.op !== "list") ||
          fields.some((p) => structs.has(p.type!) || p.a.length)
        )
          fail("Use a simple structure with scalar fields");
        c.names = fields.map((p) => p.s);
        c.children = fields.map((p, i) =>
          build(path + "." + p.s, p.type!, depth, x?.a[i], !!x || zero),
        );
      } else if (type.endsWith("stream")) {
        if (!x) fail("Provide a virtual filename");
        const file = read(evaluate(x));
        if (typeof file !== "string") fail("Expected filename");
        c.value = file;
        if (type === "ofstream") files.set(file, "");
      } else if (x) write(c, evaluate(x), true);
      else if (type === "string") c.value = "";
      else if (zero || !stack.length) c.value = 0;
      else if (v.fixed) fail("Initialize const variables");
      return c;
    }
    bind(v.s, build(v.s, ty, 0, init));
  }
  type Signal = { kind: string; node: Ast; result?: Cell } | undefined;
  function sequence(body: Ast[]): Signal {
    for (const n of body) {
      const r = execute(n);
      if (r) return r;
    }
  }
  function scoped(n: Ast): Signal {
    enter();
    const result = execute(n);
    leave();
    return result;
  }
  function test(c: Ast) {
    const ok = !!num(evaluate(c));
    record(c, "condition", detail, ok);
    return ok;
  }
  function execute(n: Ast): Signal {
    line = n.line;
    guard();
    detail = "";
    const { op, a } = n;
    if (op === "skip") return;
    if (op === "block") {
      enter();
      const r = sequence(a);
      leave();
      return r;
    }
    if (op === "if") {
      const branch = test(a[0]) ? a[1] : a[2];
      return branch ? scoped(branch) : undefined;
    }
    if (op === "switch") {
      const key = read(evaluate(a[0]));
      let i = a.findIndex(
        (p, j) =>
          j > 0 && p.a[0].op !== "default" && read(evaluate(p.a[0])) === key,
      );
      if (i < 0) i = a.findIndex((p, j) => j > 0 && p.a[0].op === "default");
      record(n, "switch", String(key));
      if (i < 0) return;
      enter();
      const r = sequence(a.slice(i).flatMap((p) => p.a.slice(1)));
      leave();
      return r?.kind === "break" ? undefined : r;
    }
    if (["for", "while", "do"].includes(op)) {
      enter();
      if (a[2]) execute(a[2]);
      loops.push(0);
      loopIds.push(++loopSerial);
      let r: Signal;
      for (;;) {
        loops[loops.length - 1]++;
        if (op !== "do" && !test(a[0])) break;
        stats.iterations++;
        const flow = scoped(a[1]);
        if (flow?.kind === "return") {
          r = flow;
          break;
        }
        if (flow?.kind === "break") break;
        if (a[3] && a[3].op !== "skip") {
          execute(a[3]);
          steps[steps.length - 1].kind = "update";
        }
        if (op === "do" && !test(a[0])) break;
      }
      loops.pop();
      loopIds.pop();
      leave();
      return r;
    }
    if (op === "return") {
      const result = a[0] ? copy(evaluate(a[0])) : undefined;
      return { kind: op, node: n, result };
    }
    if (op === "break" || op === "continue") {
      record(n);
      return { kind: op, node: n };
    }
    if (op === "delete") {
      const ptr = evaluate(a[0]),
        target = memory.get(num(ptr));
      if (!ptr.type.endsWith("*") || !target || !heap.delete(target.path!))
        fail("Invalid delete");
      retire(target);
    } else if (op === "decl") {
      for (const v of a) declare(v);
    } else if (op === "exec") evaluate(a[0]);
    else fail("Unsupported statement " + op);
    record(n);
  }
  const result = (error?: Result["error"]) => ({
    steps,
    output,
    stats,
    files: Object.fromEntries(files),
    error,
  });
  try {
    if (input.length > 60000) fail("Input is too long");
    const program = parse(code);
    for (const n of program) {
      if (n.op === "fn") functions.push(n);
      else if (n.op === "struct") structs.set(n.s, n.a);
      else execute(n);
    }
    if (!functions.some((f) => f.s === "main" && f.type === "int"))
      fail("Define int main() to start.");
    call({
      line: 1,
      s: "main",
      op: "call",
      a: [{ line: 1, s: "main", op: "name", a: [] }],
    });
    return result();
  } catch (e) {
    return result({
      line: e instanceof Problem ? e.line : line,
      message: e instanceof Error ? e.message : "Execution failed",
    });
  }
}
