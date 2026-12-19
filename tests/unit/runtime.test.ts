import { it, expect } from "vitest";
import { lex, parse } from "../../src/engine/parser";
import { run, limits } from "../../src/engine/runtime";
import { examples, example } from "../../src/data/library";
it.each(examples)("$title", (p) => {
  const r = run(p);
  expect(r.error).toBeUndefined();
  expect(r.output).toBe(p.expected);
});
const check = (body: string) => run(example("", body, ""));
it("tokens and syntax", () => {
  expect(lex("/*a*/ x++;")[1].s).toBe("++");
  expect(() => parse("int main(){int x=2}")).toThrow(/semicolon/);
});
it.each([
  ["int x;cout<<x;", "Uninitialized"],
  ["cout<<1/0;", "zero"],
  ["int a[1];cout<<a[1];", "bounds"],
  ["x=1;", "Undefined"],
  ["const int x=1;x++;", "writable"],
  ["unknown();", "arguments"],
])("diagnosis %s", (body, error) =>
  expect(check(body).error?.message).toContain(error),
);
it.each([
  ["int x=3;{int x=2;cout<<x;}cout<<x;", "23"],
  ["int x=2;int &r=x;++r;cout<<x;", "3"],
  ["cout<<-7/2;", "-3"],
  ["cout<<(false && 1/0);", "0"],
  ["for(int i=0;i<5;i++){if(i==1)continue;if(i==3)break;cout<<i;}", "02"],
  ["int *p=new int(4);cout<<*p;delete p;", "4"],
  ['char s[]="abc";cout<<s;', "abc"],
  ["string s;getline(cin,s);cout<<s;", "hi world"],
])("semantics %s", (body, expected) =>
  expect(run(example("", body, "", "", "hi world")).output).toBe(expected),
);
it("snapshots and replay", () => {
  const p = example("", "int x=1;x++;cout<<x;", "");
  const r = run(p);
  expect(r.steps[2].before[0].value).toBe("1");
  expect(
    run({
      ...p,
      patch: { address: r.steps[1].after[0].address, step: 1, value: "8" },
    }).output,
  ).toBe("9");
});
it.each(["steps", "time", "memory", "depth", "output"])("limit %s", (key) =>
  expect(
    run({
      ...example("", "while(true){cout<<1;}", ""),
      config: { ...limits, [key]: key === "time" ? -1 : 0 },
    }).error,
  ).toBeDefined(),
);
