export class Problem extends Error {
  constructor(
    public line: number,
    message: string,
  ) {
    super(message);
  }
}
export type Token = { s: string; line: number };
export function lex(code: string) {
  if (code.length > 60000)
    throw new Problem(1, "Source exceeds 60,000 characters");
  const tokens: Token[] = [];
  let line = 1;
  const pattern =
    /\s+|\/\/[^\n]*|\/\*[\s\S]*?\*\/|#\s*include\s*<(?:iostream|string|cmath|fstream|algorithm|utility|iomanip)>|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])'|[a-zA-Z_]\w*|\d+(?:\.\d*)?(?:[eE][+-]?\d+)?(?:LL|f)?|\+\+|--|&&|\|\||<<|>>|::|[+\-*/%=!<>]=|[{}()[\].,+\-*/%=!<>?:;&]/gy;
  let i = 0;
  while (i < code.length) {
    const s = pattern.exec(code)?.[0];
    if (!s)
      throw new Problem(
        line,
        "Unsupported token or unfinished literal near " + code.slice(i, i + 12),
      );
    if (!/^(?:\s|#|\/\/|\/\*)/.test(s)) tokens.push({ s, line });
    line += s.split("\n").length - 1;
    i += s.length;
  }
  return [...tokens, { s: "EOF!", line }].filter(
    (t, i) =>
      !(
        (t.s === "std" && tokens[i + 1]?.s === "::") ||
        (t.s === "::" && tokens[i - 1]?.s === "std")
      ),
  );
}
export type Ast = Token & {
  op: string;
  a: Ast[];
  type?: string;
  ref?: boolean;
  fixed?: boolean;
};
const prec = [
  "",
  "= += -= *= /= %=",
  "?",
  "||",
  "&&",
  "== !=",
  "< <= > >=",
  "<< >>",
  "+ -",
  "* / %",
].map((x) => x.split(" "));
export function parse(source: string) {
  const ts = lex(source),
    types = new Set(
      "void int long float double bool char string ifstream ofstream".split(
        " ",
      ),
    );
  let i = 0;
  const now = () => ts[i],
    at = (s: string) => now().s === s,
    take = () => ts[i++],
    eat = (s: string) => at(s) && !!take();
  function need(s: string) {
    if (!eat(s))
      throw new Problem(
        s === ";" ? ts[i - 1]?.line || 1 : now().line,
        s === ";"
          ? "Missing semicolon. Add ; after this statement."
          : "Expected " + s + " before " + now().s,
      );
  }
  function id() {
    if (!/^[a-zA-Z_]\w*$/.test(now().s) || types.has(now().s))
      throw new Problem(now().line, "Expected a name, found " + now().s);
    return take();
  }
  function type() {
    const t = take();
    if (!types.has(t.s)) throw new Problem(t.line, "Unsupported type " + t.s);
    if (t.s === "long") {
      need("long");
      return "long long";
    }
    return t.s;
  }
  function node(t: Token, op: string, ...a: Ast[]): Ast {
    return { ...t, op, a };
  }
  function list(end: string, read: () => Ast) {
    const a: Ast[] = [];
    while (!at(end)) {
      a.push(read());
      if (!eat(",")) break;
    }
    need(end);
    return a;
  }
  function paren() {
    need("(");
    const n = expr();
    need(")");
    return n;
  }
  function expr(min = 1): Ast {
    const t = now();
    let x: Ast;
    if (at("(")) x = paren();
    else if (eat("{")) x = node(t, "list", ...list("}", () => expr()));
    else if (eat("static_cast")) {
      need("<");
      const ty = type();
      need(">");
      x = { ...node(t, "cast", paren()), type: ty };
    } else if (eat("new")) {
      const ty = type();
      x = { ...node(t, "new", ...(at("(") ? [paren()] : [])), type: ty };
    } else if (["++", "--", "+", "-", "!", "&", "*"].includes(t.s)) {
      take();
      x = node(t, "prefix", expr(10));
    } else if (
      /^["'\d]/.test(t.s) ||
      ["true", "false", "nullptr"].includes(t.s)
    )
      x = node(take(), "literal");
    else x = node(id(), "name");
    for (;;) {
      const op = now();
      if (eat("(")) x = node(op, "call", x, ...list(")", () => expr()));
      else if (eat("[")) {
        x = node(op, "index", x, expr());
        need("]");
      } else if (eat(".")) x = node(id(), "member", x);
      else if (eat("++") || eat("--")) x = node(op, "post", x);
      else {
        const p = prec.findIndex((g) => g.includes(op.s));
        if (p < min) return x;
        take();
        if (op.s === "?") {
          const y = expr();
          need(":");
          x = node(op, "ternary", x, y, expr(1));
        } else x = node(op, "binary", x, expr(p === 1 ? 1 : p + 1));
      }
    }
  }
  function decl(top = false): Ast {
    const fixed = eat("const"),
      ty = type(),
      vars: Ast[] = [];
    do {
      const ref = eat("&"),
        ptr = eat("*"),
        name = id(),
        v = { ...node(name, "var"), fixed, ref, type: ty + (ptr ? "*" : "") };
      if (top && eat("(")) {
        const args = list(")", () => {
          const fixed = eat("const"),
            typeName = type(),
            ref = eat("&"),
            ptr = eat("*");
          const n = at(",") || at(")") ? now() : id();
          return {
            ...node(n, "param"),
            type: typeName + (ptr ? "*" : ""),
            ref,
            fixed,
          };
        });
        if (eat(";")) return node(name, "skip");
        need("{");
        return { ...node(name, "fn", block(name), ...args), type: ty };
      }
      while (eat("[")) {
        v.a.push(node(name, "dim", ...(at("]") ? [] : [expr()])));
        need("]");
      }
      if (eat("=") || at("{")) v.a.push(expr());
      else if (at("(")) v.a.push(paren());
      vars.push(v);
    } while (eat(","));
    need(";");
    return node(vars[0], "decl", ...vars);
  }
  function block(t: Token): Ast {
    const a: Ast[] = [];
    while (!eat("}")) {
      if (at("EOF!")) need("}");
      a.push(stmt());
    }
    return node(t, "block", ...a);
  }
  function stmt(): Ast {
    const t = now();
    if (eat("{")) return block(t);
    if (eat(";")) return node(t, "skip");
    if (types.has(t.s) || at("const")) return decl();
    if (eat("if"))
      return node(t, "if", paren(), stmt(), ...(eat("else") ? [stmt()] : []));
    if (eat("switch")) {
      const c = paren();
      need("{");
      const cases: Ast[] = [];
      while (!eat("}")) {
        const tag = now(),
          key = eat("case") ? expr() : (need("default"), node(tag, "default"));
        need(":");
        const body: Ast[] = [];
        while (!at("case") && !at("default") && !at("}")) body.push(stmt());
        cases.push(node(tag, "case", key, ...body));
      }
      return node(t, "switch", c, ...cases);
    }
    if (eat("while")) return node(t, "while", paren(), stmt());
    if (eat("do")) {
      const b = stmt();
      need("while");
      const c = paren();
      need(";");
      return node(t, "do", c, b);
    }
    if (eat("for")) {
      need("(");
      const init = stmt(),
        c = at(";") ? node({ ...t, s: "true" }, "literal") : expr();
      need(";");
      const update = at(")") ? node(t, "skip") : node(now(), "exec", expr());
      need(")");
      return node(t, "for", c, stmtAfterParen(), init, update);
    }
    if (eat("return") || eat("break") || eat("continue") || eat("delete")) {
      const n = node(t, t.s, ...(at(";") ? [] : [expr()]));
      need(";");
      return n;
    }
    const n = node(t, "exec", expr());
    need(";");
    return n;
  }
  function stmtAfterParen() {
    return stmt();
  }
  const program: Ast[] = [];
  while (!at("EOF!")) {
    if (eat("using")) {
      need("namespace");
      need("std");
      need(";");
    } else if (eat("struct")) {
      const name = id();
      need("{");
      const fields: Ast[] = [];
      while (!eat("}")) fields.push(...decl().a);
      need(";");
      types.add(name.s);
      program.push(node(name, "struct", ...fields));
    } else program.push(decl(true));
  }
  return program;
}
