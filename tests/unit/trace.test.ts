import { it, expect } from "vitest";
import { example, examples } from "../../src/data/library";
import { lessons } from "../../src/data/lessons";
import { table } from "../../src/engine/table";
import { explain } from "../../src/engine/explain";
import { run } from "../../src/engine/runtime";
it("uses the counter before increment and totals on both sides", () => {
  const r = run(example("", "int sum=0;for(int i=1;i<=5;i++){sum+=i;}", ""));
  const t = table(r.steps, true);
  expect(t.rows.map((x) => [x.values.i, x.before.sum, x.values.sum])).toEqual([
    ["1", "0", "1"],
    ["2", "1", "3"],
    ["3", "3", "6"],
    ["4", "6", "10"],
    ["5", "10", "15"],
  ]);
  expect(table(r.steps).rows.length).toBe(r.steps.length);
  expect(explain(r.steps[1], "Urdu")).toContain("محفوظ");
});
it("links every lesson to a verified program", () => {
  expect(lessons).toHaveLength(20);
  for (const l of lessons)
    expect(examples.find((x) => x.title === l[1])).toBeDefined();
});
it.each([
  [
    "int n=1;cout<<f(n)<<f(2.0);",
    "int f(int n){return n+1;} int f(double n){return 3;}",
    "23",
  ],
  ["cout<<f(4);", "int f(int); int f(int n){return n*2;}", "8"],
  ["int x=1;{int x=2;cout<<x;}cout<<x;", "", "21"],
  [
    'string s="ab";s.append("cd");s.erase(1,1);s[0]=\'z\';cout<<s<<s.find("d")<<s.length();',
    "",
    "zcd23",
  ],
  ["int a[2][2]={{1,2},{3,4}};a[1][1]++;cout<<a[1][1];", "", "5"],
  ["cout<<static_cast<int>('A')<<static_cast<double>(5)/2;", "", "652.5"],
  [
    "int x=2;switch(x){case 2:cout<<1;case 3:cout<<2;break;default:cout<<0;}",
    "",
    "12",
  ],
  ["int x=3;int &alias=x;alias*=2;cout<<x;", "", "6"],
  ["cout<<pow(2,3)<<sqrt(9);", "", "83"],
  ["cout<<x;", "int x;", "0"],
])("traces %s", (body, extra, value) => {
  const r = run(example("", body, "", extra));
  expect(r.error).toBeUndefined();
  expect(r.output).toBe(value);
});
