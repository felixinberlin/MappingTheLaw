import { defineConfig } from "vite";

// JSX like Jobcenter-Hilfe: Preact's automatic runtime, no extra plugin.
export default defineConfig({
  oxc: { jsx: { runtime: "automatic", importSource: "preact" } },
  // Relative asset paths, so the build works under any path, e.g. GitHub Pages /MappingTheLaw/.
  base: "./",
  build: { outDir: "dist", emptyOutDir: true },
});
