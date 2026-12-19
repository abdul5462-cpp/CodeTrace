import { useState, useEffect } from "react";
import {
  ArrowRight,
  BookOpen,
  Boxes,
  Braces,
  ChevronRight,
  CodeXml,
  FastForward,
  Layers,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Table2,
  Terminal,
  Workflow,
} from "lucide-react";
import { motion } from "framer-motion";
import { trace } from "../engine/client";
import type { Result } from "../engine/runtime";
import { demo, examples } from "../data/library";
import { openProgram, useData } from "../store";
import { Code, Section, Tabs, Logo, Github } from "./ui";
function LiveSample({ code }: { code: string }) {
  const [data, set] = useState<Result>(),
    [i, jump] = useState(0);
  useEffect(() => {
    const ctl = new AbortController();
    trace({ code }, ctl.signal).then((r) => {
      if (!ctl.signal.aborted) {
        set(r);
        jump(Math.min(4, r.steps.length - 1));
      }
    });
    return () => ctl.abort();
  }, [code]);
  const s = data?.steps[i];
  return (
    <section>
      <Code code={code} line={s?.line} />
      {s && (
        <>
          <div className="insight">
            {s.stack.map((x) => x.name + "(" + x.args + ")").join(" → ")}
          </div>
          <p>{s.after.map((v) => v.name + " = " + v.value).join(" · ")}</p>
          <div className="tools">
            <button
              aria-label="Previous example step"
              disabled={!i}
              onClick={() => jump(i - 1)}
            >
              <SkipBack />
            </button>
            <input
              type="range"
              aria-label="Example timeline"
              min={0}
              max={data!.steps.length - 1}
              value={i}
              onChange={(e) => jump(+e.target.value)}
            />
            <button
              aria-label="Next example step"
              disabled={i === data!.steps.length - 1}
              onClick={() => jump(i + 1)}
            >
              <SkipForward />
            </button>
          </div>
        </>
      )}
    </section>
  );
}
export function Home() {
  const [result, set] = useState<Result>(),
    [pos, seek] = useState(0),
    [play, toggle] = useState(false),
    [speed, rate] = useState(1),
    [tab, select] = useState("Arrays");
  const reduced = useData((d) => d.settings.reduced);
  useEffect(() => {
    trace(demo).then((r) => {
      set(r);
      seek(
        r.steps.findIndex((s) => s.events.some((e) => e.path === "nums[2]")),
      );
    });
  }, []);
  const all = result?.steps || [],
    s = all[pos],
    last = all.length - 1;
  useEffect(() => {
    if (play) {
      const timer = setTimeout(() => {
        if (pos >= last) toggle(false);
        else seek(pos + 1);
      }, 750 / speed);
      return () => clearTimeout(timer);
    }
  }, [play, pos, speed, last]);
  const vars = s?.after || [],
    i = Number(vars.find((v) => v.name === "i")?.value),
    sum = vars.find((v) => v.name === "sum"),
    items = vars[0]?.items?.[0] || [];
  const jump = (p: number) => {
    toggle(false);
    seek(p);
  };
  const sample = examples.find(
    (e) =>
      e.title ===
      (
        {
          Arrays: "Bubble sort",
          Functions: "Pass by reference",
          Recursion: "Recursive factorial",
        } as Record<string, string>
      )[tab],
  )!;
  return (
    <main className="landing">
      <div className="hero">
        <div className="eyebrow">
          <span className="dot" />
          Interactive C++ Visualizer
        </div>
        <h1>
          See How Your <span>Code Thinks.</span>
        </h1>
        <p>
          Write C++, visualize every step, and finally understand
          <br className="desktop" /> what happens inside your program.
        </p>
        <div className="actions">
          <a className="primary" href="#playground">
            Start Visualizing <ArrowRight />
          </a>
          <a className="secondary" href="#examples">
            <BookOpen /> Explore Examples
          </a>
        </div>
      </div>
      <div className="window">
        <div className="demoGrid">
          <div className="source">
            <header>
              <div className="file">
                <CodeXml /> main.cpp
              </div>
              <small>C++</small>
            </header>
            <Code code={demo.code} line={s?.line} />
          </div>
          <div className="visual">
            <header>
              <Workflow />
              Visualization{" "}
              <small className="live">
                <i />
                {play ? "Running" : pos === last ? "Finished" : "Paused"}
              </small>
            </header>
            <div className="memory">
              <h4>
                <Boxes /> Array <code>nums</code>
              </h4>
              <div className="cells">
                {items.map((x, j) => (
                  <div className={j === i ? "active" : ""} key={j}>
                    <b>{x}</b>
                    <small>{j}</small>
                    {j === i && (
                      <motion.strong
                        layoutId="pointer"
                        transition={{ duration: reduced ? 0 : 0.22 }}
                      >
                        ↑ i
                      </motion.strong>
                    )}
                  </div>
                ))}
              </div>
              <h4>
                <Braces />
                Variables
              </h4>
              <div className="values">
                {vars
                  .slice(1)
                  .reverse()
                  .map((v) => (
                    <div key={v.name}>
                      <span>{v.name}</span>
                      <small>{v.type}</small>
                      <motion.b
                        key={v.value}
                        initial={{ opacity: 0.4 }}
                        animate={{ opacity: 1 }}
                      >
                        {v.value}
                      </motion.b>
                    </div>
                  ))}
              </div>
              <div className="insight">
                <Terminal />
                {s?.output
                  ? "Output  " + s.output
                  : s?.condition !== undefined
                    ? "i < 5  →  " + s.condition
                    : s?.events.length && sum
                      ? "sum = " +
                        s.before.find((v) => v.name === "sum")?.value +
                        " + " +
                        items[i] +
                        " = " +
                        sum.value
                      : s?.statement}
              </div>
            </div>
          </div>
        </div>
        <div className="controls">
          <button title="Restart" onClick={() => jump(0)}>
            <RotateCcw />
          </button>
          <button
            title="Previous step"
            disabled={!pos}
            onClick={() => jump(pos - 1)}
          >
            <SkipBack />
          </button>
          <button
            title={play ? "Pause" : "Play"}
            className="primary"
            onClick={() => {
              if (pos === last) seek(0);
              toggle(!play);
            }}
          >
            {play ? (
              <Pause fill="currentColor" />
            ) : (
              <Play fill="currentColor" />
            )}
            {play ? "Pause" : "Play"}
          </button>
          <button
            title="Next step"
            disabled={pos >= last}
            onClick={() => jump(pos + 1)}
          >
            <SkipForward />
          </button>
          <input
            type="range"
            aria-label="Execution timeline"
            min="0"
            max={Math.max(0, last)}
            value={pos}
            onChange={(e) => jump(+e.target.value)}
          />
          <span>
            Step {pos + 1} / {all.length}
          </span>
          <button
            title="Speed"
            onClick={() => rate(speed === 1 ? 2 : speed === 2 ? 0.5 : 1)}
          >
            <FastForward />
            {speed}×
          </button>
        </div>
      </div>
      <Section title="Follow the program, step by step">
        <Tabs
          list={["Arrays", "Functions", "Recursion"]}
          value={tab}
          set={select}
        />
        <div className="feature">
          <LiveSample key={sample.title} code={sample.code} />
          <div>
            <Layers />
            <h3>{sample.title}</h3>
            <p>
              {tab === "Arrays"
                ? "Track each comparison and swap. Change the input array in the algorithm playground."
                : tab === "Functions"
                  ? "Follow the original variable as a second name changes its value."
                  : "Watch each call wait for the next, then see the answers travel back up the stack."}
            </p>
            <button className="secondary" onClick={() => openProgram(sample)}>
              Visualize {tab.toLowerCase()} <ChevronRight />
            </button>
          </div>
        </div>
      </Section>
      <Section title="How it works">
        <div className="cards">
          {[
            [
              <CodeXml key="a" />,
              "1. Write C++",
              "Open an example or import your own .cpp file.",
            ],
            [
              <Play key="b" />,
              "2. Step through",
              "Run, pause, or move backward through memory changes.",
            ],
            [
              <Table2 key="c" />,
              "3. Review the trace",
              "Compare steps and print the generated dry-run table.",
            ],
          ].map(([icon, title, desc]) => (
            <article key={String(title)}>
              {icon}
              <h3>{title}</h3>
              {desc}
            </article>
          ))}
        </div>
      </Section>
      <Section title="Open source, built for learning">
        <p>
          CodeTrace is MIT licensed. Contribute a lesson, improve a diagnostic,
          or add a tested language feature. See CONTRIBUTING.md in the source
          package.
        </p>
      </Section>
      <Section title="Frequently asked questions">
        {[
          [
            "Does my code leave my browser?",
            "Execution runs in a local Web Worker. Projects and progress stay in browser storage.",
          ],
          [
            "Can I run any C++ program?",
            "CodeTrace interprets an educational subset. Read Documentation for supported operations and limits.",
          ],
          [
            "Can I work offline?",
            "Yes. After the first full load and cache installation, reopen this site on the same device.",
          ],
        ].map(([q, a]) => (
          <details key={q}>
            <summary>{q}</summary>
            <p>{a}</p>
          </details>
        ))}
      </Section>
      <footer>
        <Logo />
        <a href="#docs">Documentation</a>
        <Github />
      </footer>
    </main>
  );
}
