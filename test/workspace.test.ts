import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const root = new URL("../", import.meta.url);
const pkg = JSON.parse(readFileSync(new URL("package.json", root), "utf8")) as {
  private?: boolean;
  license?: string;
  engines?: { node?: string };
  workspaces?: string[];
};

describe("workspace", () => {
  it("keeps the root package private, so it is never published by accident", () => {
    expect(pkg.private).toBe(true);
  });

  it("licenses code under Apache-2.0", () => {
    expect(pkg.license).toBe("Apache-2.0");
  });

  it("uses the Node major from .nvmrc as the minimum engine", () => {
    const nvmrc = readFileSync(new URL(".nvmrc", root), "utf8").trim();
    expect(pkg.engines?.node).toBe(`>=${nvmrc}`);
  });

  it("declares the planned workspace folders", () => {
    expect(pkg.workspaces).toEqual(["packages/*", "apps/*"]);
  });
});
