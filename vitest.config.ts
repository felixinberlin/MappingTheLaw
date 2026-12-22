import { defineConfig } from "vitest/config";
import { relationStatsPlugin } from "./apps/demo/src/relations/statsPlugin.ts";
import { syntheticStandards } from "./fixtures/synthetic-standards/vite-plugin.ts";
import { syntheticWalkthrough } from "./fixtures/synthetic-walkthrough/vite-plugin.ts";

export default defineConfig({
  plugins: [syntheticStandards(), syntheticWalkthrough(), relationStatsPlugin()],
  oxc: { jsx: { runtime: "automatic", importSource: "preact" } },
  test: {
    include: [
      "packages/*/test/**/*.test.{ts,tsx}",
      "apps/*/test/**/*.test.{ts,tsx}",
      "test/**/*.test.{ts,mjs}",
    ],
    environment: "node",
    globalSetup: "./test/build-packages.setup.mjs",
  },
});
