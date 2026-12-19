import { useState } from "react";
import { table } from "../engine/table";
import { explain } from "../engine/explain";
import { download, log, useData } from "../store";
import type { View } from "./inspect";
export function DryRun({
  r,
  pos,
  jump,
  practice = false,
  hidden,
  title = "Practice",
}: View & { practice?: boolean; hidden?: string[]; title?: string }) {
  const [summary, toggle] = useState(false),
    [fn, filter] = useState(""),
    [omit, set] = useState<string[]>([]),
    [answers, fill] = useState<Record<string, string>>({}),
    [reveal, show] = useState(false),
    [hint, help] = useState("");
  const { names, rows } = table(r.steps, summary, fn),
    columns = names.filter((n) => !omit.includes(n)),
    lang = useData((d) => d.settings.language);
  const headers = [
    "Step",
    "Line",
    "Function",
    "Loop",
    "Test",
    ...columns.flatMap((n) => (summary ? ["Previous " + n, n] : [n])),
    "Output",
  ];
  const data = rows.map(({ s, i, fn, values, before }) => [
    String(i + 1),
    String(s.line),
    fn + (s.stack.length ? " #" + s.stack.at(-1)?.id : ""),
    s.loops.join("."),
    String(s.condition ?? ""),
    ...columns.flatMap((n) =>
      summary ? [before[n] ?? "", values[n] ?? ""] : [values[n] ?? ""],
    ),
    s.output,
  ]);
  function exportData(csv = false) {
    const content = [headers, ...data]
      .map((row) =>
        row
          .map((x) =>
            csv
              ? '"' +
                (/^[=+@-]/.test(x) ? "'" : "") +
                x.replaceAll('"', '""') +
                '"'
              : x,
          )
          .join(csv ? "," : "\t"),
      )
      .join("\n");
    if (csv) download("trace.csv", content);
    else void navigator.clipboard.writeText(content);
  }
  const blanks: Record<string, string> = {};
  const rendered = data.map((row, j) => {
    const { s, i } = rows[j];
    return (
      <tr className={i === pos ? "selected" : ""} key={i}>
        {row.map((x, k) => {
          const changed =
              k >= 5 && k < row.length - 1 && x && data[j - 1]?.[k] !== x,
            key = i + "-" + headers[k];
          if (
            practice &&
            x &&
            k >= 5 &&
            k < row.length - 1 &&
            (hidden?.length ? hidden.includes(headers[k]) : changed) &&
            x !== "—"
          ) {
            blanks[key] = x;
            return (
              <td key={k}>
                <input
                  aria-label={key}
                  className={
                    !answers[key] ? "" : answers[key] === x ? "new" : "error"
                  }
                  value={reveal ? x : answers[key] || ""}
                  disabled={reveal}
                  onFocus={() => help(explain(s, lang))}
                  onChange={(e) => fill({ ...answers, [key]: e.target.value })}
                />
              </td>
            );
          }
          return (
            <td className={changed ? "changed" : ""} key={k}>
              {k === 0 ? (
                <button
                  onClick={() => {
                    jump(i);
                    help(explain(s, lang));
                  }}
                >
                  {x}
                </button>
              ) : (
                x
              )}
            </td>
          );
        })}
      </tr>
    );
  });
  const total = Object.keys(blanks).length,
    score = Object.keys(blanks).filter((k) => answers[k] === blanks[k]).length;
  return (
    <div className="dry">
      <div className="tools">
        {practice ? (
          <>
            <b>
              {score} / {total}
            </b>
            {!total && (
              <span>
                No matching variable cells. Try a program with initialized
                variables.
              </span>
            )}
            <button
              disabled={reveal || !total}
              onClick={() => {
                show(true);
                log("Dry run", title, score === total);
              }}
            >
              Submit & reveal
            </button>
            <button
              onClick={() => {
                fill({});
                show(false);
              }}
            >
              Retry
            </button>
            <span>{hint || "Select a blank for a hint."}</span>
          </>
        ) : (
          <>
            <button onClick={() => toggle(!summary)}>
              {summary ? "All statements" : "Iteration summary"}
            </button>
            <select
              aria-label="Function filter"
              value={fn}
              onChange={(e) => filter(e.target.value)}
            >
              <option value="">All functions</option>
              {Array.from(
                new Set(r.steps.map((x) => x.stack.at(-1)?.name || "Global")),
              ).map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
            {names.map((n) => (
              <label key={n}>
                <input
                  type="checkbox"
                  checked={!omit.includes(n)}
                  onChange={() =>
                    set(
                      omit.includes(n)
                        ? omit.filter((x) => x !== n)
                        : [...omit, n],
                    )
                  }
                />
                {n}
              </label>
            ))}
            <button onClick={() => exportData()}>Copy</button>
            <button onClick={() => exportData(true)}>CSV</button>
            <button onClick={() => window.print()}>Print / PDF</button>
          </>
        )}
      </div>
      <table>
        <thead>
          <tr>
            {headers.map((x, i) => (
              <th key={i}>{x}</th>
            ))}
          </tr>
        </thead>
        <tbody>{rendered}</tbody>
      </table>
    </div>
  );
}
