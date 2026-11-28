import { defineConfig } from "vite";

// JSX like Jobcenter-Hilfe: Preact's automatic runtime, no extra plugin.
export default defineConfig({
  oxc: { jsx: { runtime: "automatic", importSource: "preact" } },
  build: { outDir: "dist", emptyOutDir: true },
});
