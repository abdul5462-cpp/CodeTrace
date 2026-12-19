"use client";
import { useEffect, useState } from "react";
import { MotionConfig } from "framer-motion";
import { decompressFromEncodedURIComponent } from "lz-string";
import { Home } from "../components/home";
import { Playground } from "../components/playground";
import {
  Docs,
  Practice,
  Learn,
  Library,
  Dashboard,
} from "../components/academy";
import { Github, Logo, Theme } from "../components/ui";
import { useData, load, persist, update } from "../store";
const routes: Record<string, React.ComponentType> = {
  home: Home,
  playground: Playground,
  examples: Library,
  learn: Learn,
  practice: Practice,
  dashboard: Dashboard,
  docs: Docs,
};
export default function Page() {
  const [route, set] = useState("home"),
    { ready, settings, warning } = useData();
  useEffect(() => {
    void load();
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator)
      void navigator.serviceWorker.register("/sw.js");
    window.addEventListener("pagehide", persist);
    return () => window.removeEventListener("pagehide", persist);
  }, []);
  useEffect(() => {
    if (!ready) return;
    function navigate() {
      let path = location.hash.slice(1);
      if (path.startsWith("share=")) {
        try {
          if (path.length > 32000) throw Error();
          const { code, input, title } = JSON.parse(
            decompressFromEncodedURIComponent(path.slice(6)),
          );
          if (
            typeof code !== "string" ||
            typeof input !== "string" ||
            typeof title !== "string" ||
            code.length > 60000
          )
            throw Error();
          update({ current: { code, input, title } });
          path = "playground";
          history.replaceState(null, "", "#playground");
        } catch {
          alert("Invalid share link");
          path = "home";
        }
      }
      set(Object.hasOwn(routes, path) ? path : "home");
      window.scrollTo(0, 0);
    }
    navigate();
    window.addEventListener("hashchange", navigate);
    return () => window.removeEventListener("hashchange", navigate);
  }, [ready]);
  useEffect(() => {
    const query = matchMedia("(prefers-color-scheme: light)");
    const apply = () => {
      document.documentElement.dataset.theme =
        settings.theme === "System"
          ? query.matches
            ? "Light"
            : "Dark"
          : settings.theme;
    };
    apply();
    query.addEventListener("change", apply);
    return () => query.removeEventListener("change", apply);
  }, [settings.theme]);
  const Current = routes[route];
  return (
    <MotionConfig
      reducedMotion={settings.reduced || !settings.motion ? "always" : "user"}
      transition={{ duration: settings.motion * 0.16 }}
    >
      {warning && <div role="alert">{warning}</div>}
      {route !== "playground" && (
        <nav>
          <div>
            <Logo />
            <div className="links">
              {[
                "Playground",
                "Learn",
                "Examples",
                "Practice",
                "Documentation",
                "Dashboard",
              ].map((x) => (
                <a
                  key={x}
                  href={
                    "#" + (x === "Documentation" ? "docs" : x.toLowerCase())
                  }
                >
                  {x}
                </a>
              ))}
            </div>
            <div className="end">
              <Github />
              <Theme />
            </div>
          </div>
        </nav>
      )}
      <Current />
    </MotionConfig>
  );
}
