// SPDX-License-Identifier: Apache-2.0
import { readFileSync } from "node:fs";
import { readRelease } from "./release.ts";
import { renderReference, type ReferencePageOptions } from "./render.ts";

export function buildReferencePage(options?: ReferencePageOptions) {
  const theme = new URL(import.meta.resolve("@mappingthelaw/theme/theme.css"));
  const styles = new URL("./reference.css", import.meta.url);
  const css = [theme, styles].map((file) => readFileSync(file, "utf8")).join("\n");
  return renderReference(readRelease(), css, options);
}
