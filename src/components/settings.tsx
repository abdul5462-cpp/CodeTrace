import { clearData, configure, defaults, useData } from "../store";
export function Settings() {
  const s = useData((d) => d.settings);
  const choices: Record<string, (string | number)[]> = {
    theme: ["Light", "Dark", "System"],
    speed: [0.25, 0.5, 1, 2, 5, 0],
    language: ["English", "Urdu", "Roman Urdu"],
    family: ["JetBrains Mono Variable", "Consolas", "monospace"],
  };
  const labels = {
    theme: "Theme",
    font: "Font size",
    family: "Editor font",
    tab: "Tab width",
    wrap: "Word wrap",
    numbers: "Line numbers",
    minimap: "Minimap",
    speed: "Speed (0 = instant)",
    language: "Explanation language",
    motion: "Animation intensity (0–2)",
    sound: "Sound on completion",
    reduced: "Reduced motion",
    steps: "Step limit",
    depth: "Call depth",
    memory: "Trace budget (MiB)",
    output: "Output characters",
    time: "Time (ms)",
  };
  const max: Record<string, number> = {
    steps: 10000,
    depth: 100,
    memory: 64,
    output: 50000,
    time: 10000,
    motion: 2,
    font: 32,
    tab: 8,
  };
  return (
    <div className="pad settings">
      {Object.entries(s).map(([k, x]) => (
        <label key={k}>
          {labels[k as keyof typeof labels]}
          {choices[k] ? (
            <select
              value={String(x)}
              onChange={(e) =>
                configure({
                  [k]: typeof x === "number" ? +e.target.value : e.target.value,
                })
              }
            >
              {choices[k].map((y) => (
                <option key={y}>{y}</option>
              ))}
            </select>
          ) : typeof x === "boolean" ? (
            <input
              type="checkbox"
              checked={x}
              onChange={() => configure({ [k]: !x })}
            />
          ) : (
            <input
              type="number"
              key={String(x)}
              defaultValue={x}
              onBlur={(e) => {
                const n = Math.min(
                  max[k],
                  Math.max(
                    k === "motion" ? 0 : k === "font" ? 10 : 1,
                    Math.floor(+e.target.value),
                  ),
                );
                configure({ [k]: n });
                e.target.value = String(n);
              }}
            />
          )}
        </label>
      ))}
      <button onClick={() => configure(defaults)}>Reset settings</button>
      <button className="error" onClick={clearData}>
        Clear local data
      </button>
    </div>
  );
}
