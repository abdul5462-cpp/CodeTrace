import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Result, Step, Variable } from "../engine/runtime";
import { previous, explain } from "../engine/explain";
import { useData } from "../store";
import { Tabs } from "./ui";
export type View = { r: Result; pos: number; jump: (n: number) => void };
const address = (n: number) => "0x" + n.toString(16).toUpperCase();
export function Arrays({ s, memory = false }: { s: Step; memory?: boolean }) {
  return (
    <>
      {s.after
        .filter((v) => v.items)
        .map((v) => (
          <article key={v.address + v.name}>
            <h3>
              {v.name} <small>{v.type}</small>
            </h3>
            {v.items!.map((row, j) => (
              <div key={j} className="cells">
                {v.items!.length > 1 && <small>r{j}</small>}
                {row.map((x, k) => {
                  const path =
                      v.name +
                      (v.items!.length > 1 ? "[" + j + "]" : "") +
                      "[" +
                      k +
                      "]",
                    active = s.events.filter((e) => e.path === path).at(-1);
                  return (
                    <div
                      key={k}
                      className={
                        active
                          ? "active"
                          : v.items!.length > 1 && j === k
                            ? "diagonal"
                            : ""
                      }
                    >
                      <motion.b
                        initial={{
                          y: 5,
                          x:
                            active?.action === "swap"
                              ? s.events.find((e) => e.action === "swap")
                                  ?.path === path
                                ? 35
                                : -35
                              : 0,
                        }}
                        animate={{ y: 0, x: 0 }}
                        key={x}
                      >
                        {x}
                      </motion.b>
                      <small>{k}</small>
                      {active && <strong>↑ {active.action}</strong>}
                      {memory && <small>{address(v.addresses![j][k])}</small>}
                    </div>
                  );
                })}
              </div>
            ))}
          </article>
        ))}
    </>
  );
}
function Tree({ r, pos, jump }: View) {
  const [zoom, set] = useState(1);
  const calls = r.steps
    .slice(0, pos + 1)
    .flatMap((s, i) =>
      s.kind === "call"
        ? [
            {
              ...s.stack.at(-1)!,
              parent: s.stack.at(-2)?.id,
              i,
              depth: s.stack.length,
            },
          ]
        : [],
    );
  const returns = new Map(
    r.steps
      .slice(0, pos + 1)
      .filter((s) => s.kind === "return")
      .map((s) => [s.stack.at(-1)?.id, s.detail]),
  );
  function branch(parent?: number): React.ReactNode {
    return calls
      .filter((c) => c.parent === parent)
      .map((c) => (
        <motion.div
          key={c.id}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <details open>
            <summary>
              {c.name}({c.args}) · depth {c.depth} ·{" "}
              {returns.has(c.id)
                ? "returned " +
                  returns.get(c.id) +
                  (calls.some((ch) => ch.name === c.name) &&
                  !calls.some((ch) => ch.parent === c.id) &&
                  calls.some((ch) => ch.name === c.name && ch.id !== c.id)
                    ? " · base case"
                    : "")
                : "active"}
            </summary>
            <button onClick={() => jump(c.i)}>Inspect step {c.i + 1}</button>
            {branch(c.id)}
          </details>
        </motion.div>
      ));
  }
  return (
    <>
      <label>
        Zoom
        <input
          type="range"
          min=".5"
          max="2"
          step=".1"
          value={zoom}
          onChange={(e) => set(+e.target.value)}
        />
      </label>
      <div
        className="treeViewport"
        onPointerDown={(e) => {
          if ((e.target as HTMLElement).closest("summary,button")) return;
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId))
            e.currentTarget.scrollBy(-e.movementX, -e.movementY);
        }}
      >
        <div style={{ zoom, width: "max-content" }}>{branch()}</div>
      </div>
    </>
  );
}
export function Inspect({
  r,
  pos,
  jump,
  change,
}: { change: (v: Variable) => void } & View) {
  const [tab, set] = useState("Variables"),
    [compare, choose] = useState(0),
    s = r.steps[pos],
    lang = useData((d) => d.settings.language);
  const variables = s
    ? [
        ...s.after,
        ...s.before.filter(
          (b) =>
            !s.after.some(
              (v) =>
                b.name === v.name &&
                v.address === b.address &&
                v.frame === b.frame,
            ),
        ),
      ]
    : [];
  return (
    <>
      <Tabs
        list={[
          "Variables",
          "Arrays",
          "Stack",
          "Tree",
          "Memory",
          "Changes",
          "Stats",
        ]}
        set={set}
        value={tab}
      />
      <div className="pad scroll">
        {!s ? (
          <p>Run or step through the code to inspect memory.</p>
        ) : (
          <>
            <article className="note" dir="auto">
              {explain(s, lang)}
            </article>
            {tab === "Variables" && (
              <>
                {variables.map((v) => {
                  const old = previous(s, v),
                    gone = !s.after.includes(v);
                  return (
                    <details
                      key={v.frame + v.name + v.address}
                      className={
                        gone
                          ? "gone"
                          : !old
                            ? "new"
                            : old.value !== v.value
                              ? "changed"
                              : ""
                      }
                    >
                      <summary>
                        <code>
                          {v.name}{" "}
                          <small>
                            {v.type} {v.ref ? "&" : ""}
                          </small>
                          　{old?.value ?? "–"} →{" "}
                          <motion.b
                            key={v.value}
                            initial={{ opacity: 0.35 }}
                            animate={{ opacity: 1 }}
                          >
                            {gone ? "left scope" : v.value}
                          </motion.b>
                        </code>
                      </summary>
                      <p>
                        {v.scope} #{v.frame} · simulated {address(v.address)}
                      </p>
                      {v.editable && !gone && (
                        <button className="secondary" onClick={() => change(v)}>
                          What if…
                        </button>
                      )}
                      <p>Value history</p>
                      {r.steps.map((x, i) => {
                        const item = x.after.find(
                          (y) => y.address === v.address && v.name === y.name,
                        );
                        return item &&
                          previous(x, item)?.value !== item.value ? (
                          <button key={i} onClick={() => jump(i)}>
                            #{i + 1} {item.value}
                          </button>
                        ) : null;
                      })}
                    </details>
                  );
                })}
                <Arrays s={s} />
              </>
            )}
            {tab === "Arrays" && (
              <>
                <p>
                  Arrows mark reads and writes. A shaded diagonal marks equal
                  row and column indices.
                </p>
                <Arrays s={s} />
                <p>
                  {s.events.map((e) => e.action + " " + e.path).join(" · ")}
                </p>
              </>
            )}
            {tab === "Stack" && (
              <AnimatePresence>
                {s.stack
                  .slice()
                  .reverse()
                  .map((f) => (
                    <motion.article
                      key={f.id}
                      initial={{ y: -8, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      exit={{ opacity: 0 }}
                    >
                      <h3>
                        {f.name}({f.args})
                      </h3>
                      {s.after
                        .filter((v) => v.frame === f.id)
                        .map((v) => (
                          <p key={v.address + v.name}>
                            {v.name} {v.ref ? "↔ " + address(v.address) : ""} ={" "}
                            {v.value}
                          </p>
                        ))}
                      <small>
                        Return to{" "}
                        {f.name === "main" ? "exit" : "line " + f.line}{" "}
                        {s.kind === "return" && s.stack.at(-1) === f
                          ? " → " + s.detail
                          : ""}
                      </small>
                    </motion.article>
                  ))}
              </AnimatePresence>
            )}
            {tab === "Tree" && <Tree {...{ r, pos, jump }} />}
            {tab === "Memory" && (
              <>
                <p>
                  Simulated addresses only. A reference shares a slot. A pointer
                  stores the address of its target. Each simulated slot uses an
                  8-byte stride.
                </p>
                {["Global", "Stack", "Heap"].map((k, i) => (
                  <article key={k}>
                    <h3>{k}</h3>
                    {s.after
                      .filter((v) =>
                        i === 0
                          ? !v.frame
                          : i === 1
                            ? v.frame > 0
                            : v.frame < 0,
                      )
                      .map((v) => (
                        <motion.p
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          key={v.name + v.address}
                        >
                          <code>
                            {address(v.address)} · {v.name}{" "}
                            {v.ref ? "↔" : v.type.endsWith("*") ? "→" : "="}{" "}
                            {v.value}
                          </code>
                        </motion.p>
                      ))}
                  </article>
                ))}
                <Arrays s={s} memory />
              </>
            )}
            {tab === "Changes" && (
              <>
                <label>
                  Compare step{" "}
                  <input
                    type="number"
                    min={1}
                    max={r.steps.length}
                    value={compare + 1}
                    onChange={(e) => choose(+e.target.value - 1)}
                  />{" "}
                  with {pos + 1}
                </label>
                {[
                  ...new Set(
                    [...(r.steps[compare]?.after || []), ...s.after].map(
                      (v) => v.address,
                    ),
                  ),
                ].map((a) => {
                  const x = r.steps[compare]?.after.find(
                      (v) => v.address === a,
                    ),
                    y = s.after.find((v) => v.address === a);
                  return x?.value !== y?.value ? (
                    <p key={a}>
                      {(x || y)?.name} {x?.value ?? "–"} → {y?.value ?? "–"}
                    </p>
                  ) : null;
                })}
                <pre>
                  {r.steps[compare]?.output} → {s.output}
                </pre>
              </>
            )}
            {tab === "Stats" && (
              <>
                <h3>Entire run</h3>
                {Object.entries(r.stats).map(([k, v]) => (
                  <p key={k}>
                    {k}　{v}
                  </p>
                ))}
              </>
            )}
          </>
        )}
      </div>
    </>
  );
}
