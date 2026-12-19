import { ReactNode } from "react";
import { Moon, Sun, ArrowUpRight } from "lucide-react";
import { configure, useData } from "../store";
export function Logo() {
  return (
    <a className="logo" href="#home">
      <img width="34" height="34" alt="" src="/logo.svg" />
      CodeTrace
    </a>
  );
}
export function Theme() {
  const theme = useData((d) => d.settings.theme);
  return (
    <button
      className="icon"
      aria-label="Switch theme"
      title="Switch theme"
      onClick={() =>
        configure({
          theme:
            document.documentElement.dataset.theme === "Light"
              ? "Dark"
              : "Light",
        })
      }
    >
      {theme === "Light" ? <Moon /> : <Sun />}
    </button>
  );
}
export function Github() {
  return (
    <a
      href="https://github.com/abdul5462-cpp/CodeTrace"
      title="Explore related projects on GitHub"
      target="_blank"
      rel="noreferrer"
    >
      <svg width="19" height="19" viewBox="0 0 24 24" fill="currentColor">
        <path d="M12 1a11 11 0 0 0-3.48 21.44c.55.1.75-.24.75-.53v-2.08c-3.06.66-3.7-1.3-3.7-1.3-.5-1.27-1.23-1.61-1.23-1.61-1-.68.08-.67.08-.67 1.1.08 1.68 1.13 1.68 1.13.98 1.68 2.57 1.19 3.2.91.1-.71.38-1.19.7-1.46-2.45-.28-5.02-1.22-5.02-5.44 0-1.2.43-2.19 1.13-2.96-.11-.28-.49-1.4.11-2.92 0 0 .93-.3 3.03 1.13a10.5 10.5 0 0 1 5.5 0c2.1-1.43 3.03-1.13 3.03-1.13.6 1.52.22 2.64.1 2.92.71.77 1.14 1.76 1.14 2.96 0 4.23-2.58 5.16-5.03 5.43.4.34.75 1.01.75 2.05v3.04c0 .3.2.64.76.53A11 11 0 0 0 12 1" />
      </svg>
      GitHub <ArrowUpRight size={13} />
    </a>
  );
}
export function Tabs({
  list,
  value,
  set,
}: {
  list: string[];
  value: string;
  set: (x: string) => void;
}) {
  return (
    <div className="tabs">
      {list.map((x) => (
        <button key={x} aria-pressed={x === value} onClick={() => set(x)}>
          {x}
        </button>
      ))}
    </div>
  );
}
export function Section({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="wrap">
      <h2>{title}</h2>
      {children}
    </section>
  );
}
export function Code({ code, line }: { code: string; line?: number }) {
  return (
    <pre className="code">
      {code.split("\n").map((s, i) => (
        <div key={i} className={line === i + 1 ? "current" : ""}>
          <em>{i + 1}</em>
          {s
            .split(
              /(\/\/.*|".*?"|#include|<iostream>|<string>|\b(?:int|for|return|double|if|using|namespace|void|while|char|bool|else)\b|\b\d+\b|\b(?:main|cout|cin|std|endl)\b)/g,
            )
            .map((w, j) => (
              <span
                key={j}
                className={
                  j % 2
                    ? /^\d/.test(w)
                      ? "number"
                      : /^[<"]/.test(w)
                        ? "str"
                        : /^(main|cout|cin|std|endl)$/.test(w)
                          ? "func"
                          : "keyword"
                    : ""
                }
              >
                {w}
              </span>
            ))}
        </div>
      ))}
    </pre>
  );
}
