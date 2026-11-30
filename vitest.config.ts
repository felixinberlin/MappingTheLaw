import { defineConfig } from "vitest/config";
import { syntheticStandards } from "./fixtures/synthetic-standards/vite-plugin.ts";

export default defineConfig({
  plugins: [syntheticStandards()],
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
