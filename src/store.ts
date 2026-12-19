import { create } from "zustand";
import { get, set, del } from "idb-keyval";
import { limits } from "./engine/runtime";
import { demo, Program } from "./data/library";
export const defaults = {
  theme: "Dark",
  font: 15,
  family: "JetBrains Mono Variable",
  tab: 4,
  wrap: true,
  numbers: true,
  minimap: false,
  speed: 1,
  language: "English",
  motion: 1,
  sound: false,
  reduced: false,
  ...limits,
};
export type Project = Pick<Program, "title" | "code" | "input"> & {
  hidden?: string[];
};
export type Activity = {
  name: string;
  kind: string;
  time: number;
  correct?: boolean;
  program?: Project;
};
type Data = {
  projects: Project[];
  settings: typeof defaults;
  activity: Activity[];
  current: Project;
  ready: boolean;
  warning: string;
};
const initial: Data = {
  projects: [],
  settings: defaults,
  activity: [],
  current: demo,
  ready: false,
  warning: "",
};
export const useData = create<Data>(() => initial);
export const update = useData.setState;
export function configure(changes: Partial<typeof defaults>) {
  update((d) => ({ settings: { ...d.settings, ...changes } }));
}
export function log(
  kind: string,
  name: string,
  correct?: boolean,
  program?: Project,
) {
  update((d) => ({
    activity: [
      { kind, name, time: Date.now(), correct, program },
      ...d.activity,
    ],
  }));
}
export function openProgram(p: Project) {
  update({
    current: { title: p.title, code: p.code, input: p.input, hidden: p.hidden },
  });
  location.hash = "playground";
}
export function save(p: Project) {
  update((d) => ({
    current: p,
    projects: [p, ...d.projects.filter((q) => q.title !== p.title)],
  }));
}
export function download(name: string, text: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text]));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
export function clearData() {
  if (confirm("Clear all CodeTrace projects, activity and settings?")) {
    update({ ...initial, ready: true });
    void del("codetrace");
  }
}
export async function load() {
  try {
    const data = await get<Data>("codetrace");
    if (data) update({ ...data, settings: { ...defaults, ...data.settings } });
  } catch {
    update({ warning: "Browser storage unavailable" });
  }
  update({ ready: true });
}
let timer: ReturnType<typeof setTimeout>;
export function persist() {
  const data = useData.getState();
  if (data.ready && !data.warning)
    set("codetrace", data).catch(() =>
      update({ warning: "Local save failed. Export your work." }),
    );
}
useData.subscribe(() => {
  clearTimeout(timer);
  timer = setTimeout(persist, 250);
});
