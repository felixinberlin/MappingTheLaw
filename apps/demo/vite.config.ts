import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

// JSX like Jobcenter-Hilfe: Preact's automatic runtime, no extra plugin.
export default defineConfig({
  oxc: { jsx: { runtime: "automatic", importSource: "preact" } },
  // Relative asset paths, so the build works under any path, e.g. GitHub Pages /MappingTheLaw/.
  base: "./",
  build: {
    outDir: "dist",
    emptyOutDir: true,
    // One site with two pages. Cytoscape stays in chunks that only the explorer page loads.
    rolldownOptions: {
      input: {
        demo: fileURLToPath(new URL("index.html", import.meta.url)),
        explorer: fileURLToPath(new URL("explorer/index.html", import.meta.url)),
      },
    },
  },
});
