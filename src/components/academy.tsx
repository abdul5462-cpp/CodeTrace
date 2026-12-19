import { useEffect, useState } from "react";
import { algorithm, algorithms, examples } from "../data/library";
import { lessons } from "../data/lessons";
import { trace } from "../engine/client";
import { openProgram, useData, log } from "../store";
import { Code, Section, Tabs } from "./ui";
export function Library() {
  const [q, search] = useState(""),
    [name, select] = useState(algorithms[0]),
    [raw, set] = useState("7, 4, 1, 9, 6"),
    [key, target] = useState(6);
  return (
    <Section title="Examples">
      <article>
        <h3>Algorithm playground</h3>
        <div className="tools">
          <select
            aria-label="Algorithm"
            onChange={(e) => select(e.target.value)}
          >
            {algorithms.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
          <input
            aria-label="Array"
            value={raw}
            onChange={(e) => set(e.target.value)}
          />
          {name.includes("search") && (
            <label>
              Target{" "}
              <input
                type="number"
                value={key}
                onChange={(e) => target(+e.target.value)}
              />
            </label>
          )}
          <button
            className="primary"
            onClick={() => {
              const a = raw.split(",").map(Number);
              if (
                !raw.trim() ||
                a.length > 30 ||
                !a.every(Number.isSafeInteger) ||
                !Number.isSafeInteger(key)
              )
                return alert("Enter 1 to 30 comma-separated integers.");
              openProgram(algorithm(name, a, key));
            }}
          >
            Open algorithm
          </button>
        </div>
        {name === "Binary search" && <p>Input sorted before searching.</p>}
      </article>
      <input
        className="search"
        placeholder="Search programs"
        value={q}
        onChange={(e) => search(e.target.value)}
      />
      <div className="cards">
        {examples
          .filter((x) => x.title.toLowerCase().includes(q.toLowerCase()))
          .map((x) => (
            <button
              className="secondary"
              key={x.title}
              onClick={() => openProgram(x)}
            >
              {x.title}
            </button>
          ))}
      </div>
    </Section>
  );
}
export function Learn() {
  const [idx, set] = useState(0),
    [answer, pick] = useState("");
  const [topic, name, text, syntax, tip, task, quiz, correct, wrong] =
      lessons[idx],
    p = examples.find((x) => x.title === name)!;
  return (
    <Section title="Learn C++">
      <div className="course">
        <div>
          {lessons.map(([t], i) => (
            <button
              key={t}
              aria-pressed={idx === i}
              onClick={() => {
                set(i);
                pick("");
              }}
            >
              {i + 1}. {t}
            </button>
          ))}
        </div>
        <article>
          <h2>{topic}</h2>
          <p>{text}</p>
          <pre>{syntax}</pre>
          <Code code={p.code} />
          {p.input && <p>Input {p.input}</p>}
          <p>Expected output</p>
          <pre>{p.expected}</pre>
          <button className="primary" onClick={() => openProgram(p)}>
            Visualize example
          </button>
          <h3>Common mistake</h3>
          <p>{tip}</p>
          <h3>Try it</h3>
          <p>{task}</p>
          <h3>{quiz}</h3>
          {(idx % 3 ? [wrong, correct] : [correct, wrong]).map((x) => (
            <button
              key={x}
              className="secondary"
              onClick={() => {
                pick(x);
                log("Lesson", topic, x === correct);
              }}
            >
              {x}
            </button>
          ))}{" "}
          {answer &&
            (answer === correct ? "Correct · lesson completed" : "Try again")}
        </article>
      </div>
    </Section>
  );
}
const levels = ["Beginner", "Easy", "Medium", "Hard", "Advanced"];
const order = [
  1, 2, 3, 4, 5, 49, 50, 51, 52, 54, 6, 7, 8, 9, 12, 17, 18, 19, 0, 53, 34, 35,
  36, 37, 38, 39, 42, 43, 48, 13, 10, 11, 14, 15, 16, 20, 21, 25, 27, 28, 40,
  41, 44, 45, 46, 47, 22, 23, 24, 26, 29, 30, 31, 32, 33,
];
const questions = order.map((i) => examples[i]);
export function Practice() {
  const [mode, set] = useState("Predict the Output"),
    [index, choose] = useState(0);
  return (
    <Section title="Practice">
      <Tabs
        list={["Predict the Output", "Dry run", "Exam", "Bug hunt"]}
        value={mode}
        set={(x) => {
          set(x);
          if (x === "Dry run") choose(18);
        }}
      />
      {mode !== "Bug hunt" && (
        <div className="tools">
          <select
            aria-label="Difficulty"
            value={Math.floor(index / 11)}
            onChange={(e) => choose(+e.target.value * 11)}
          >
            {levels.map((x, i) => (
              <option key={x} value={i}>
                {x}
              </option>
            ))}
          </select>
          <select
            aria-label="Question"
            value={index}
            onChange={(e) => choose(+e.target.value)}
          >
            {questions.map((x, i) => (
              <option key={i} value={i}>
                Q{i + 1} · {x.title}
              </option>
            ))}
          </select>
        </div>
      )}
      <Question
        key={mode + index}
        {...{ mode, index }}
        next={() => choose((index + 1) % questions.length)}
      />
    </Section>
  );
}
function Question({
  mode,
  index,
  next,
}: {
  mode: string;
  index: number;
  next: () => void;
}) {
  const p = questions[index],
    exam = mode === "Exam",
    bug = mode === "Bug hunt",
    dry = mode === "Dry run";
  const bugs = [
    ["int x=3; cout<<x+2", "5"],
    ["int a[]={3,8}; cout<<a[2];", "8"],
    ["int n=6;cout<<n/0;", "3"],
  ];
  const [b, change] = useState(0),
    [answer, set] = useState(""),
    [result, submit] = useState(""),
    [seconds, time] = useState(60),
    [reveal, show] = useState(false);
  const broken =
      "#include <iostream>\nusing namespace std;\nint main(){\n    " +
      bugs[b][0] +
      "\n}",
    [source, edit] = useState(broken);
  function grade() {
    const ok = answer.trimEnd() === p.expected.trimEnd();
    submit(ok ? "Correct!" : "Incorrect. Expected output");
    log(mode, p.title, ok);
  }
  useEffect(() => {
    if (!exam || result) return;
    if (!seconds) {
      grade();
      return;
    }
    const timer = setTimeout(() => time(seconds - 1), 1000);
    return () => clearTimeout(timer);
  });
  if (bug)
    return (
      <article>
        <h3>Fix the program to print {bugs[b][1]}</h3>
        <textarea value={source} onChange={(e) => edit(e.target.value)} />
        <button
          className="primary"
          onClick={async () => {
            const r = await trace({ code: source });
            const ok = !r.error && r.output === bugs[b][1];
            submit(
              r.error?.message || (ok ? "Correct!" : "Output was " + r.output),
            );
            log(mode, "Bug " + (b + 1), ok);
          }}
        >
          Test fix
        </button>{" "}
        <button
          onClick={() => {
            const i = (b + 1) % bugs.length;
            change(i);
            edit(
              "#include <iostream>\nusing namespace std;\nint main(){\n    " +
                bugs[i][0] +
                "\n}",
            );
            submit("");
          }}
        >
          Next bug
        </button>
        <p>{result}</p>
      </article>
    );
  return (
    <div className="pair">
      <article>
        <Code code={p.code} />
        {p.input && <p>Input · {p.input}</p>}
      </article>
      <article>
        <h3>
          {dry ? "Fill the missing values" : "What will this program print?"}
        </h3>
        {dry ? (
          <button
            className="primary"
            onClick={() => openProgram({ ...p, hidden: [] })}
          >
            Open table exercise
          </button>
        ) : (
          <>
            {exam && <h3>{seconds}s left</h3>}
            <textarea
              aria-label="Your prediction"
              disabled={!!result}
              value={answer}
              onChange={(e) => set(e.target.value)}
            />
            {!result ? (
              <button className="primary" onClick={grade}>
                Submit answer
              </button>
            ) : (
              <>
                <h3>{result}</h3>
                <pre>{p.expected}</pre>
                <button
                  onClick={() => {
                    set("");
                    submit("");
                    time(60);
                    show(false);
                  }}
                >
                  Retry
                </button>
                <button onClick={() => show(true)}>Reveal explanation</button>
                <button onClick={() => openProgram(p)}>Visualize</button>
                {reveal && <Explanation index={index} />}
              </>
            )}
          </>
        )}
        <button onClick={next}>Next question →</button>
      </article>
    </div>
  );
}
function Explanation({ index }: { index: number }) {
  const [items, set] = useState<string[]>([]),
    lang = useData((d) => d.settings.language);
  useEffect(() => {
    trace(questions[index]).then(async (r) => {
      const { explain } = await import("../engine/explain");
      set(r.steps.map((s) => explain(s, lang)));
    });
  }, [index, lang]);
  return (
    <ol>
      {items.map((x, i) => (
        <li key={i}>{x}</li>
      ))}
    </ol>
  );
}
export function Dashboard() {
  const history = useData((s) => s.activity),
    runs = history.filter((x) => x.kind === "Run"),
    answers = history.filter((x) => !["Lesson", "Run"].includes(x.kind)),
    completed = new Set(
      history
        .filter((x) => x.kind === "Lesson" && x.correct)
        .map((x) => x.name),
    ),
    wins = answers.filter((x) => x.correct);
  return (
    <Section title="My dashboard">
      <div className="cards">
        {[
          runs.length + " programs executed",
          new Set(answers.map((x) => x.name)).size + " questions attempted",
          (answers.length
            ? Math.round((100 * wins.length) / answers.length) + "%"
            : "—") + " correct",
          completed.size + " / 20 topics completed",
        ].map((x) => (
          <article key={x}>{x}</article>
        ))}
      </div>
      <progress value={completed.size} max={20} />
      <h3>Achievements</h3>
      <p>
        {[
          runs.length && "First trace",
          wins.length && "First correct answer",
          completed.size && "First lesson",
        ]
          .filter(Boolean)
          .join(" · ") || "Run your first program to get started."}
      </p>
      <h3>Review next</h3>
      <p>
        {[
          ...new Set(
            history.filter((x) => x.correct === false).map((x) => x.name),
          ),
        ].join(", ") || "No missed questions yet."}
      </p>
      <h3>Recent programs</h3>
      {runs.slice(0, 6).map((x, i) => (
        <button
          className="secondary"
          key={i}
          onClick={() => openProgram(x.program!)}
        >
          {x.name}
        </button>
      ))}
      <h3>Activity history</h3>
      {history.map((x, i) => (
        <p key={i}>
          {new Date(x.time).toLocaleString()} · {x.kind} · {x.name} ·{" "}
          {x.correct ? "Passed" : "Review"}
        </p>
      ))}
    </Section>
  );
}
export function Docs() {
  return (
    <Section title="Documentation">
      <article>
        <h3>Start a trace</h3>
        <p>
          Open Examples, choose a program and press F5 to run or pause. Use F10
          to step over a call, F9 to rewind, and Ctrl+S to save a named project.
          Click the margin beside a line number to toggle a breakpoint. Supply
          input before running.
        </p>
        <h3>Read the trace</h3>
        <p>
          Steps show state after each operation. Green marks new variables and
          true tests, cyan marks changes, amber marks false tests. Expand a
          variable to see its history or change a value with What if. This
          replays one edit from the beginning. Stop interrupts a worker or
          pauses playback. Reset clears the trace.
        </p>
        <h3>Supported C++ subset</h3>
        <p>
          Use main, scalar declarations, arithmetic, branches, loops, arrays up
          to two dimensions, simple structures, functions, recursion,
          references, scalar pointers, cin, cout and basic text streams.
          Addresses are simulated. File contents last for one run.
        </p>
        <h3>Limits</h3>
        <p>
          This teaching interpreter is not a conforming compiler. Use ASCII,
          small integers, explicit array sizes or brace initializers, and one
          side effect per expression. Avoid templates, classes, macros, STL
          containers, pointer arithmetic, array parameters, bitwise operations
          and undefined behavior. Integer precision stops at JavaScript safe
          integers. Type checking, overload resolution, formatting and memory
          accounting are simplified.
        </p>
        <h3>Offline and privacy</h3>
        <p>
          Projects and activity live on this device. Use Files to back up or
          restore projects. Shared links include the source and input. Inspect
          them before running. Clear local data in Settings.
        </p>
        <a href="#dashboard">My dashboard →</a>
      </article>
    </Section>
  );
}
