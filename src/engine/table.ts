import type { Step } from "./runtime";
export function table(steps: Step[], summary = false, filter = "") {
  const names = Array.from(
    new Set(steps.flatMap((x) => x.after.map((v) => v.name))),
  );
  const rows = steps
    .map((s, i) => {
      const frame = s.stack.at(-1);
      const visible = s.after.filter(
        (v) => v.frame === 0 || v.frame === frame?.id,
      );
      return {
        s,
        i,
        fn: frame?.name || "Global",
        values: Object.fromEntries(visible.map((v) => [v.name, v.value])),
        before: Object.fromEntries(s.before.map((v) => [v.name, v.value])),
      };
    })
    .filter((row) => !filter || row.fn === filter);
  if (!summary) return { names, rows };
  const groups = new Map<string, (typeof rows)[number]>();
  for (const row of rows) {
    const { s } = row;
    if (
      !s.loops.length ||
      (s.kind === "condition" && s.condition === false) ||
      s.kind === "update"
    )
      continue;
    const key =
      s.stack.at(-1)?.id + "-" + s.loops.join(".") + "-" + s.loopIds.join(".");
    const first = groups.get(key);
    groups.set(key, { ...row, before: first?.before || row.before });
  }
  return { names, rows: Array.from(groups.values()).sort((x, y) => x.i - y.i) };
}
