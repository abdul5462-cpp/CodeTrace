import Editor, { loader, OnMount } from "@monaco-editor/react";
import type { editor } from "monaco-editor";
import { useState, useEffect, useRef } from "react";
import {
  FilePlus,
  FolderOpen,
  Save,
  Download,
  Upload,
  Play,
  Pause,
  Square,
  RotateCcw,
  StepBack,
  StepForward,
  ArrowDownToLine,
  CornerDownRight,
  CornerUpLeft,
  Share2,
  Settings2,
  Maximize,
  PanelRight,
  PanelBottom,
  PanelLeft,
  X,
  Menu,
} from "lucide-react";
import { compressToEncodedURIComponent } from "lz-string";
import {
  configure,
  download,
  log,
  openProgram,
  Project,
  save,
  update,
  useData,
} from "../store";
import { examples, example } from "../data/library";
import { trace } from "../engine/client";
import type { Patch, Result } from "../engine/runtime";
import { explain } from "../engine/explain";
import { Logo, Theme, Tabs } from "./ui";
import { Inspect } from "./inspect";
import { DryRun } from "./table";
import { Settings } from "./settings";
loader.config({ paths: { vs: "/monaco/vs" } });
const empty: Result["steps"] = [];
export function Playground() {
  const { current: p, projects, settings, activity } = useData(),
    { code, input, title } = p;
  const [r, result] = useState<Result>(),
    [pos, seek] = useState(0),
    [playing, play] = useState(false),
    [busy, wait] = useState(false),
    [panel, set] = useState(p.hidden ? "Practice" : "Console"),
    [mobile, view] = useState(p.hidden ? "Console" : "Editor"),
    [side, sidebar] = useState(""),
    [breaks, mark] = useState<number[]>([]),
    [ed, mount] = useState<editor.IStandaloneCodeEditor>(),
    [logic, challenge] = useState(false),
    [modified, modify] = useState(false),
    [right, toggle] = useState(true),
    [bottom, expand] = useState(true),
    [left, wide] = useState(true),
    [split, width] = useState(55),
    [height, resize] = useState(32),
    [other, second] = useState(
      examples.find((x) => x.title === "Pass by reference")!.code,
    ),
    [pair, compare] = useState<Result[]>(),
    [url, link] = useState("");
  const controller = useRef<AbortController | null>(null),
    file = useRef<HTMLInputElement>(null);
  const steps = r?.steps || empty,
    s = steps[pos],
    last = steps.length - 1;
  const jump = (i: number) => {
    play(false);
    seek(Math.max(0, Math.min(i, last)));
  };
  function stop() {
    controller.current?.abort();
    wait(false);
    play(false);
  }
  function reset() {
    stop();
    result(undefined);
    seek(0);
    modify(false);
    compare(undefined);
  }
  function edit(changes: Partial<Project>) {
    reset();
    update({ current: { ...p, ...changes } });
  }
  function open(q: Project) {
    reset();
    mark([]);
    openProgram(q);
    sidebar("");
    view("Editor");
    set("Console");
  }
  function show(tab: string) {
    set(tab);
    expand(true);
    view(tab === "Dry run" ? "Dry run" : "Console");
  }
  async function start(mode = "run", patch?: Patch) {
    stop();
    const control = new AbortController();
    controller.current = control;
    wait(true);
    const data = await trace(
      { code, input, config: settings, patch },
      control.signal,
    );
    if (control.signal.aborted) return;
    wait(false);
    result(data);
    modify(!!patch);
    log("Run", title, !data.error, p);
    if (data.error) {
      show("Errors");
      seek(Math.max(0, data.steps.length - 1));
    } else {
      seek(patch?.step || 0);
      play(mode === "run");
      if (panel === "Errors") show("Console");
    }
  }
  function next(mode = "into") {
    if (!s) return void start("step");
    let target = pos + 1;
    if (mode === "out")
      while (target <= last && steps[target].stack.length >= s.stack.length)
        target++;
    if (mode === "over")
      while (target <= last && steps[target].stack.length > s.stack.length)
        target++;
    jump(target);
  }
  useEffect(() => () => controller.current?.abort(), []);
  useEffect(() => {
    if (!playing || !s) return;
    const timer = setTimeout(
      () => {
        if (pos >= last) {
          play(false);
          if (settings.sound) {
            const ctx = new AudioContext(),
              tone = ctx.createOscillator(),
              gain = ctx.createGain();
            gain.gain.value = 0.04;
            tone.connect(gain).connect(ctx.destination);
            tone.start();
            tone.stop(ctx.currentTime + 0.12);
            tone.onended = () => void ctx.close();
          }
          return;
        }
        let i = pos + 1;
        if (!settings.speed)
          while (
            i < last &&
            !breaks.includes(steps[i].line) &&
            !(logic && steps[i].condition !== undefined)
          )
            i++;
        if (logic && steps[i].condition !== undefined) {
          const answer = confirm(
            "Line " +
              steps[i].line +
              " • " +
              steps[i].statement +
              "\nWill this be true? OK = true, Cancel = false",
          );
          alert(
            (answer === steps[i].condition ? "Correct! " : "Try again. ") +
              explain(steps[i], settings.language),
          );
          play(false);
        }
        if (breaks.includes(steps[i].line)) play(false);
        seek(i);
      },
      settings.speed ? 650 / settings.speed : 0,
    );
    return () => clearTimeout(timer);
  }, [playing, s, pos, last, steps, settings, logic, breaks]);
  const mounted: OnMount = (editor, monaco) => {
    mount(editor);
    editor.onMouseDown((e) => {
      const n = e.target.position?.lineNumber;
      if (
        n &&
        e.target.type === monaco.editor.MouseTargetType.GUTTER_GLYPH_MARGIN
      )
        mark((old) =>
          old.includes(n) ? old.filter((x) => x !== n) : [...old, n],
        );
    });
  };
  useEffect(() => {
    if (!ed || !ed.getModel()) return;
    const current =
      r?.error && pos === Math.max(0, last) ? r.error.line : s?.line;
    const decoration = (line: number, cls: string) => ({
      range: {
        startLineNumber: line,
        endLineNumber: line,
        startColumn: 1,
        endColumn: 1,
      },
      options: {
        isWholeLine: true,
        className: cls,
        glyphMarginClassName: cls === "breakpoint" ? "redDot" : undefined,
      },
    });
    const decorations = ed.createDecorationsCollection([
      ...breaks.map((n) => decoration(n, "breakpoint")),
      ...(steps[pos - 1] ? [decoration(steps[pos - 1].line, "past")] : []),
      ...(current
        ? [
            decoration(
              current,
              r?.error && pos === Math.max(0, last)
                ? "badLine"
                : s?.condition === true
                  ? "yesLine"
                  : s?.condition === false
                    ? "noLine"
                    : "nowLine",
            ),
          ]
        : []),
    ]);
    if (current) ed.revealLineInCenterIfOutsideViewport(current);
    return () => {
      if (ed.getModel()) decorations.clear();
    };
  }, [ed, s, breaks, pos, steps, last, r]);
  function saveAs(copy = false) {
    const name = prompt("Project name", title + (copy ? " copy" : ""))?.trim();
    if (
      name &&
      (!projects.some((x) => x.title === name) ||
        confirm("Replace " + name + "?"))
    )
      save({ ...p, title: name });
  }
  function run() {
    if (playing) play(false);
    else if (s && pos < last) play(true);
    else void start();
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.key === "F5") {
        e.preventDefault();
        run();
      }
      if (e.key === "F10") {
        e.preventDefault();
        next("over");
      }
      if (e.key === "F9") {
        e.preventDefault();
        jump(pos - 1);
      }
      if (e.ctrlKey && e.key === "s") {
        e.preventDefault();
        saveAs();
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  function btn(
    name: string,
    Icon: typeof Play,
    handler: () => void,
    disabled = false,
  ) {
    return (
      <button
        key={name}
        title={name}
        aria-label={name}
        onClick={handler}
        disabled={disabled}
      >
        <Icon />
      </button>
    );
  }
  function share() {
    const u =
      location.origin +
      "/#share=" +
      compressToEncodedURIComponent(JSON.stringify({ code, input, title }));
    if (u.length > 32000) {
      alert("Too long for a share link. Export the program instead.");
      return;
    }
    link(u);
    sidebar("Share");
    void navigator.clipboard.writeText(u).catch(() => {});
  }
  const viewData = { r: r!, jump, pos },
    error = r?.error,
    bad = error && code.split("\n")[error.line - 1],
    fixed =
      error?.message.includes("semicolon") && bad && !bad.includes("//")
        ? bad.trimEnd() + ";"
        : "";
  const light =
    typeof document !== "undefined" &&
    document.documentElement.dataset.theme === "Light";
  return (
    <main className={"ide mobile" + mobile.replace(" ", "")}>
      <div className="toolbar">
        <Logo />
        {btn("File explorer", Menu, () => sidebar(side ? "" : "Files"))}
        {btn("New file", FilePlus, () => open(example("Untitled", "", "")))}
        {btn("Open file", FolderOpen, () => sidebar("Files"))}
        {btn("Save file (Ctrl+S)", Save, () => saveAs())}
        {btn("Import file", Upload, () => file.current?.click())}
        <input
          ref={file}
          hidden
          type="file"
          accept=".cpp,.txt,.json"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (!f) return;
            if (f.size > 2000000) return alert("File too large");
            const text = await f.text();
            if (!f.name.endsWith(".json"))
              return open({ title: f.name, code: text, input: "" });
            try {
              const data = JSON.parse(text);
              const list: Project[] = Array.isArray(data) ? data : [data];
              if (
                !list.length ||
                list.some(
                  (x) =>
                    typeof x.title !== "string" ||
                    typeof x.input !== "string" ||
                    typeof x.code !== "string" ||
                    (x.hidden && !Array.isArray(x.hidden)),
                )
              )
                throw Error();
              if (
                Array.isArray(data) &&
                confirm("Add backup projects to the library?")
              )
                update({ projects: [...list, ...projects] });
              open(list[0]);
              if (list[0].hidden) show("Practice");
            } catch {
              alert("Invalid backup");
            }
          }}
        />
        {btn("Export .cpp", Download, () =>
          download(title.replace(/\.cpp$/, "") + ".cpp", code),
        )}
        <span className="spacer" />
        {btn("Share", Share2, share)}
        {btn("Settings", Settings2, () => sidebar("Settings"))}
        <Theme />
        {btn("Fullscreen", Maximize, () =>
          document.fullscreenElement
            ? document.exitFullscreen()
            : document.documentElement.requestFullscreen(),
        )}
      </div>
      <div className="toolbar execution">
        <button
          disabled={busy}
          className="primary"
          title="Run or pause (F5)"
          onClick={run}
        >
          {playing ? <Pause /> : <Play />}
          {busy
            ? "Tracing…"
            : playing
              ? "Pause"
              : s && pos < last
                ? "Continue"
                : "Run"}
        </button>
        {btn("Stop", Square, stop)}
        {btn("Reset", RotateCcw, reset)}
        {btn("Previous step (F9)", StepBack, () => jump(pos - 1), !pos)}
        {btn("Next step", StepForward, () => next(), busy)}
        {btn("Step into", ArrowDownToLine, () => next(), busy)}
        {btn("Step over (F10)", CornerDownRight, () => next("over"), busy)}
        {btn("Step out", CornerUpLeft, () => next("out"), busy)}
        <select
          aria-label="Speed"
          value={settings.speed}
          onChange={(e) => configure({ speed: +e.target.value })}
        >
          {[0.25, 0.5, 1, 2, 5, 0].map((x) => (
            <option key={x} value={x}>
              {x ? x + "×" : "Instant"}
            </option>
          ))}
        </select>
        <input
          type="range"
          min="0"
          max={Math.max(0, last)}
          value={pos}
          aria-label="Timeline"
          onChange={(e) => jump(+e.target.value)}
        />
        <span>
          {modified ? "Modified · " : ""}
          {s ? pos + 1 : 0} / {steps.length}
        </span>
        <label>
          <input
            type="checkbox"
            checked={logic}
            onChange={() => challenge(!logic)}
          />
          Logic challenge
        </label>
        {btn("Toggle editor", PanelLeft, () => {
          wide(!left);
          toggle(true);
        })}
        {btn("Toggle inspector", PanelRight, () => {
          toggle(!right);
          wide(true);
        })}
        {btn("Toggle console", PanelBottom, () => expand(!bottom))}
      </div>
      <div className="mobileTabs">
        <Tabs
          list={["Editor", "Visualization", "Console", "Dry run"]}
          value={mobile}
          set={(x) => {
            view(x);
            if (x === "Dry run" || x === "Console") show(x);
          }}
        />
      </div>
      <div className="workspace">
        {side && (
          <aside>
            <header>
              {side}
              <button onClick={() => sidebar("")}>
                <X />
              </button>
            </header>
            {side === "Settings" ? (
              <Settings />
            ) : side === "Share" ? (
              <div className="pad">
                <p>
                  Copy this link. It includes code and input. Shared programs
                  require a manual run.
                </p>
                <textarea
                  readOnly
                  onFocus={(e) => e.target.select()}
                  value={url}
                />
                {url.length > 8000 && (
                  <p>Long link. Consider exporting a file.</p>
                )}
              </div>
            ) : (
              <div className="pad">
                <a href="#examples">Examples</a>
                <a href="#learn">Learning topics</a>
                <a href="#practice">Practice</a>
                <a href="#dashboard">Dashboard</a>
                <a href="#docs">Documentation</a>
                <h3>Saved programs</h3>
                {projects.map((q, i) => (
                  <div key={i}>
                    <button onClick={() => open(q)}>{q.title}</button>
                    <button
                      onClick={() => {
                        if (confirm("Delete " + q.title + "?"))
                          update({ projects: projects.filter((x) => x !== q) });
                      }}
                    >
                      Delete
                    </button>
                  </div>
                ))}
                <button onClick={() => saveAs(true)}>Duplicate current</button>
                <button
                  onClick={() =>
                    download("projects.json", JSON.stringify([p, ...projects]))
                  }
                >
                  Backup projects
                </button>
                <button onClick={() => file.current?.click()}>
                  Restore / import
                </button>
                <h3>Execution history</h3>
                {activity
                  .filter((x) => x.program)
                  .slice(0, 30)
                  .map((x, i) => (
                    <button key={i} onClick={() => open(x.program!)}>
                      {x.name} · {new Date(x.time).toLocaleString()}
                    </button>
                  ))}
              </div>
            )}
          </aside>
        )}
        <div className="panes">
          <div className="upper">
            <div
              className={"editor pane " + (!left ? "closed" : "")}
              style={{ width: right ? split + "%" : "100%" }}
            >
              <header>
                {title} <small>C++ · Local draft</small>
              </header>
              <div className="editorBox">
                <Editor
                  onMount={mounted}
                  language="cpp"
                  theme={light ? "vs" : "vs-dark"}
                  value={code}
                  onChange={(x) => {
                    if (x !== undefined && x !== code) edit({ code: x });
                  }}
                  options={{
                    automaticLayout: true,
                    fontFamily: '"' + settings.family + '",monospace',
                    fontSize: settings.font,
                    minimap: { enabled: settings.minimap },
                    glyphMargin: true,
                    lineNumbers: settings.numbers ? "on" : "off",
                    tabSize: settings.tab,
                    wordWrap: settings.wrap ? "on" : "off",
                    scrollBeyondLastLine: false,
                    padding: { top: 14 },
                  }}
                />
              </div>
            </div>
            {right && left && (
              <div
                className="grip"
                onPointerDown={(e) =>
                  e.currentTarget.setPointerCapture(e.pointerId)
                }
                onPointerMove={(e) => {
                  if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                    const rect =
                      e.currentTarget.parentElement!.getBoundingClientRect();
                    width(
                      Math.min(
                        80,
                        Math.max(
                          20,
                          (100 * (e.clientX - rect.left)) / rect.width,
                        ),
                      ),
                    );
                  }
                }}
              />
            )}
            <div className={"inspector pane " + (!right ? "closed" : "")}>
              <Inspect
                {...viewData}
                r={r || { steps: [], stats: {}, files: {}, output: "" }}
                change={(v) => {
                  stop();
                  const value = prompt(
                    "Replace " + v.name + " after step " + (pos + 1),
                    v.value,
                  );
                  if (value !== null)
                    void start("step", {
                      step: pos,
                      address: v.address,
                      value,
                    });
                }}
              />
            </div>
          </div>

          {bottom && (
            <div
              className="grip rowGrip"
              onPointerDown={(e) =>
                e.currentTarget.setPointerCapture(e.pointerId)
              }
              onPointerMove={(e) => {
                if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                  const rect =
                    e.currentTarget.parentElement!.getBoundingClientRect();
                  resize(
                    Math.min(
                      80,
                      Math.max(
                        15,
                        (100 * (rect.bottom - e.clientY)) / rect.height,
                      ),
                    ),
                  );
                }
              }}
            />
          )}
          <div
            className={"bottom pane " + (!bottom ? "closed" : "")}
            style={{ height: height + "%" }}
          >
            <Tabs
              value={panel}
              set={set}
              list={[
                "Console",
                "Input",
                "Dry run",
                "Errors",
                "Logs",
                "Compare",
                "Practice",
                "Teacher",
              ]}
            />
            <div className="scroll pad">
              {panel === "Console" && (
                <>
                  <pre>{s?.output || "No output yet."}</pre>
                  {r && Object.keys(r.files).length > 0 && (
                    <details>
                      <summary>Virtual files at end of run</summary>
                      <pre>{JSON.stringify(r.files, null, 2)}</pre>
                    </details>
                  )}
                </>
              )}
              {panel === "Input" && (
                <textarea
                  placeholder="Enter cin or getline input before running"
                  value={input}
                  onChange={(e) => edit({ input: e.target.value })}
                />
              )}
              {panel === "Errors" &&
                (error ? (
                  <>
                    <strong className="error">
                      Line {error.line} · {error.message}
                    </strong>
                    <pre>{bad}</pre>
                    <p>
                      {error.message.includes("zero")
                        ? "Check for a zero divisor and handle it before dividing."
                        : error.message.includes("bounds")
                          ? "Use indices from zero to one less than the length."
                          : error.message.includes("Input")
                            ? "Supply the missing values in the Input tab."
                            : error.message.includes("Expected")
                              ? "Check this line and the preceding delimiter."
                              : "Check the highlighted expression and its types."}
                    </p>
                    {fixed && (
                      <>
                        <pre>{fixed}</pre>
                        <button
                          className="secondary"
                          onClick={() =>
                            edit({
                              code: code
                                .split("\n")
                                .map((x, i) =>
                                  i === error.line - 1 ? fixed : x,
                                )
                                .join("\n"),
                            })
                          }
                        >
                          Apply semicolon
                        </button>
                      </>
                    )}
                  </>
                ) : (
                  "No errors reported."
                ))}
              {panel === "Logs" &&
                steps.map((x, i) => (
                  <div key={i}>
                    <button onClick={() => jump(i)}>
                      #{i + 1} L{x.line} · {explain(x, settings.language)}{" "}
                      {x.input && "Input " + x.input}
                    </button>
                  </div>
                ))}
              {["Dry run", "Practice"].includes(panel) &&
                (r ? (
                  <DryRun
                    key={panel + code}
                    {...viewData}
                    practice={panel === "Practice"}
                    hidden={p.hidden}
                    title={title}
                  />
                ) : (
                  <button onClick={() => start("step")}>Generate table</button>
                ))}
              {panel === "Teacher" && (
                <>
                  <p>
                    Set the program and Input above. Enter variable names to
                    hide in the student table, separated by commas.
                  </p>
                  <button
                    className="secondary"
                    onClick={() => {
                      const names = prompt("Variables to hide", "sum,i");
                      if (names)
                        download(
                          "exercise.json",
                          JSON.stringify({
                            ...p,
                            hidden: names.split(",").map((x) => x.trim()),
                          }),
                        );
                    }}
                  >
                    Export exercise
                  </button>
                  <button onClick={() => file.current?.click()}>
                    Import exercise
                  </button>
                </>
              )}
              {panel === "Compare" && (
                <>
                  <div className="tools">
                    <button
                      onClick={() => {
                        open(
                          examples.find((x) => x.title === "Pass by value")!,
                        );
                        second(
                          examples.find((x) => x.title === "Pass by reference")!
                            .code,
                        );
                        show("Compare");
                      }}
                    >
                      Value vs reference
                    </button>
                    <button
                      className="secondary"
                      onClick={async () => {
                        stop();
                        const ctl = new AbortController();
                        controller.current = ctl;
                        const outputs = await Promise.all(
                          [code, other].map((code) =>
                            trace(
                              { code, input, config: settings },
                              ctl.signal,
                            ),
                          ),
                        );
                        if (!ctl.signal.aborted) compare(outputs);
                      }}
                    >
                      Run both
                    </button>
                  </div>
                  <div className="pair">
                    {[code, other].map((x, i) => (
                      <div key={i}>
                        <textarea
                          aria-label={"Program " + (i + 1)}
                          readOnly={!i}
                          value={x}
                          onChange={(e) => {
                            second(e.target.value);
                            compare(undefined);
                          }}
                        />
                        <pre>
                          {pair?.[i].error?.message ?? pair?.[i].output}
                        </pre>
                        {pair?.[i].steps.map((item, j) => (
                          <p key={j}>{explain(item, settings.language)}</p>
                        ))}
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
