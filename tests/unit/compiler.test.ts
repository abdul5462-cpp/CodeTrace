import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { it, expect } from "vitest";
import { examples } from "../../src/data/library";
import { run } from "../../src/engine/runtime";

// Only hard-coded, reviewed fixtures. Never import browser storage or user code.
const compiler = ["g++", "clang++"].find(
  (c) => spawnSync(c, ["--version"], { timeout: 3000 }).status === 0,
);
it.skipIf(!compiler)(
  "matches a native compiler on built-in programs",
  () => {
    const dir = mkdtempSync(join(tmpdir(), "codetrace-fixtures-"));
    try {
      const exe = join(
        dir,
        process.platform === "win32" ? "example.exe" : "example",
      );
      for (const p of examples) {
        writeFileSync(join(dir, "example.cpp"), p.code);
        const build = spawnSync(
          compiler!,
          ["-std=c++17", "example.cpp", "-o", exe],
          { cwd: dir, encoding: "utf8", timeout: 12000 },
        );
        expect(build.status, p.title + " " + build.stderr).toBe(0);
        const actual = spawnSync(exe, [], {
          cwd: dir,
          input: p.input,
          encoding: "utf8",
          timeout: 2000,
        });
        expect(actual.status, p.title).toBe(0);
        expect(actual.stdout.replaceAll("\r\n", "\n"), p.title).toBe(
          run(p).output,
        );
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  },
  180000,
);
