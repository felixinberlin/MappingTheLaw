// SPDX-License-Identifier: Apache-2.0
// Independent Neo4j double-import check for Release 0.1.0 Cypher export.
// Runs outside `npm run check` using a throwaway Docker container (`neo4j:5.26-community`).
import { execFileSync } from "node:child_process";
import { strict as assert } from "node:assert";
import { fileURLToPath } from "node:url";
import { releaseToCypher } from "@mappingthelaw/open-data";
import { readExportRelease } from "../../../scripts/read-export-release.ts";

const ROOT = fileURLToPath(new URL("../../..", import.meta.url));
const IMAGE = "neo4j:5.26-community";
const CONTAINER = `mtl-cypher-verify-${process.pid}`;

function docker(...args) {
  return execFileSync("docker", args, { cwd: ROOT, encoding: "utf8", maxBuffer: 16 * 1024 * 1024 });
}

function cypher(statement, input) {
  return execFileSync(
    "docker",
    ["exec", "-i", CONTAINER, "cypher-shell", "--format", "plain", ...(statement ? [statement] : [])],
    { cwd: ROOT, input, encoding: "utf8", maxBuffer: 16 * 1024 * 1024, stdio: ["pipe", "pipe", "pipe"] },
  );
}

function scalar(query) {
  const lines = cypher(query).trim().split(/\r?\n/);
  assert.ok(lines.length >= 2, `Unexpected cypher-shell output: ${lines.join(" | ")}`);
  return lines[1].trim();
}

function assertReleaseCounts(phase) {
  assert.equal(scalar("MATCH (c:Concept) RETURN count(c);"), "262", `${phase}: Concept count`);
  assert.equal(scalar("MATCH (n:Norm) RETURN count(n);"), "186", `${phase}: Norm count`);
  assert.equal(scalar("MATCH ()-[r]->() RETURN count(r);"), "668", `${phase}: Relation count`);
  assert.equal(
    scalar("MATCH ()-[r]->() WHERE r.expertStatus IS NULL RETURN count(r);"),
    "0",
    `${phase}: Relations missing expertStatus`,
  );
  assert.equal(
    scalar("MATCH ()-[r]->() WHERE r.expertStatus = 'offen' RETURN count(r);"),
    "668",
    `${phase}: Relations with expertStatus = 'offen'`,
  );
  assert.equal(
    scalar("MATCH ()-[r]->() WHERE r.evidenceStatus = 'ausstehend' RETURN count(r);"),
    "668",
    `${phase}: Relations with evidenceStatus = 'ausstehend'`,
  );
  const constraints = cypher("SHOW CONSTRAINTS YIELD name RETURN name;");
  assert.ok(constraints.includes("concept_id"), `${phase}: missing concept_id constraint`);
  assert.ok(constraints.includes("norm_id"), `${phase}: missing norm_id constraint`);
}

async function waitForNeo4j() {
  const deadline = Date.now() + 90_000;
  while (Date.now() < deadline) {
    try {
      if (scalar("RETURN 1;") === "1") return;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 1500));
    }
  }
  throw new Error("Timed out waiting for Neo4j container to become ready.");
}

async function main() {
  const release = readExportRelease(`${ROOT}data/releases/0.1.0`);
  const script = releaseToCypher(release);

  docker("run", "-d", "--rm", "--name", CONTAINER, "-e", "NEO4J_AUTH=none", IMAGE);
  try {
    await waitForNeo4j();
    const version = scalar("CALL dbms.components() YIELD name, versions WHERE name = 'Neo4j Kernel' RETURN versions[0];")
      .replace(/^"|"$/g, "");

    // Import 1
    cypher(null, script);
    assertReleaseCounts("import 1");

    // Import 2 (idempotency check)
    cypher(null, script);
    assertReleaseCounts("import 2");

    // Deliberate break: insert a relationship without expertStatus and verify the check catches it.
    cypher(null, "CREATE (a:Concept {id: '__BREAK_A'})-[:REQUIRES {id: '__BREAK_REL'}]->(b:Concept {id: '__BREAK_B'});\n");
    assert.equal(
      scalar("MATCH ()-[r]->() WHERE r.expertStatus IS NULL RETURN count(r);"),
      "1",
      "Deliberate missing expertStatus must be detected",
    );

    console.log(
      `Neo4j ${version}: double import of Release 0.1.0 succeeded idempotently ` +
        "(262 Concepts, 186 Norms, 668 Relations, all with expertStatus='offen', deliberate break caught).",
    );
  } finally {
    try {
      docker("rm", "-f", CONTAINER);
    } catch {
      // Container may already be stopped/removed via --rm.
    }
  }
}

await main();
