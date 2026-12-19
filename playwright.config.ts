import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests/e2e",
  workers: 1,
  timeout: 60000,
  use: {
    channel: process.platform === "win32" ? "msedge" : undefined,
    baseURL: "http://127.0.0.1:3100",
    viewport: { width: 1440, height: 1000 },
  },
  webServer: {
    command:
      "node node_modules/serve/build/main.js out -l tcp://127.0.0.1:3100",
    port: 3100,
    reuseExistingServer: true,
  },
});
