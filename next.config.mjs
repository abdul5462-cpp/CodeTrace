import { cpSync } from "node:fs";
cpSync("node_modules/monaco-editor/min/vs", "public/monaco/vs", {
  recursive: true,
  force: false,
});
export default {
  devIndicators: false,
  output: "export",
  webpack(config) {
    config.output.workerChunkLoading = "import-scripts";
    return config;
  },
};
