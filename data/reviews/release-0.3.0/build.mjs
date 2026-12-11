#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
// Builds release 0.3.0: the graph of release 0.2.0, unchanged, plus ELI markers from four official RIS files
// (decision E27). Offline and deterministic: the same files give the same bytes.
//
//   npm run build:packages
//   node data/reviews/release-0.3.0/build.mjs --xml-dir <folder with the four RIS files>
//
// The folder may hold other files; only the four below, recognised by their SHA-256, are read. Where to get them:
// README.md next to this script.

import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { buildEliMarkers } from "../../../packages/eli/dist/index.js";
import { parseLegalDocMl } from "../../../packages/legaldocml/dist/index.js";
import { createValidators, describeErrors } from "../../../scripts/schema-validator.mjs";

const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
const BASE = join(ROOT, "data", "releases", "0.2.0");
const OUT = join(ROOT, "data", "releases", "0.3.0");
const RELEASE = "0.3.0";
const KNOWN_AT = "2026-12-11";

/** The four RIS files (LegalDocML.de, namespace norm/0.1), as in the NeuRIS legislation snapshot of 10.12.2026. */
export const SOURCES = [
  { law: "SGB II", sha256: "7a9ea928b0160c0293c641f884a8c2dc37b2c982ee7876fa2dcc12360d68375c", path: "eli/bund/bgbl-1/2003/s2955/2026-04-16/2/deu/2026-07-14/regelungstext-1.xml" },
  { law: "SGG", sha256: "da7f049a1611d94d570456b6041fd2f39d4c6f79efdaf22010f608e1a67b4870", path: "eli/bund/bgbl-1/1953/s1239/2026-10-22/1/deu/2026-11-09/regelungstext-1.xml" },
  { law: "SGB XII", sha256: "bde1cb3febee163bf184baffb63884ba2bb62f8792a14d38b095f73004ab60ec", path: "eli/bund/bgbl-1/2003/s3023/2026-07-24/1/deu/2026-07-31/regelungstext-1.xml" },
  { law: "GrusiGV", sha256: "58a1a3fb968edc6d93d80003514f974d193edea38edb1bc850dfa791ccfbf6a1", path: "eli/bund/bgbl-1/2007/s2942/2026-04-16/1/deu/2026-06-30/regelungstext-1.xml" },
];

/** Files of 0.2.0 taken over byte for byte. */
const COPIED = [
  "concepts.json", "norms.json", "relations.json", "model-assessments.json", "experts.json",
  "expert-votes.json", "expert-status.json", "sources.json", "review.json",
];

const sha256 = (data) => createHash("sha256").update(data).digest("hex");
const json = (value) => `${JSON.stringify(value, null, 2)}\n`;
function stop(message) {
  console.error(message);
  process.exit(2);
}

const { values } = parseArgs({ options: { "xml-dir": { type: "string" } } });
if (!values["xml-dir"]) stop("Usage: node data/reviews/release-0.3.0/build.mjs --xml-dir <folder with the four RIS files>");

// The base must be exactly the published 0.2.0.
const baseManifest = JSON.parse(readFileSync(join(BASE, "manifest.json"), "utf8"));
for (const name of COPIED) {
  const digest = `sha256:${sha256(readFileSync(join(BASE, name)))}`;
  if (baseManifest.files[name] !== digest) stop(`Release 0.2.0 differs from its manifest: ${name}`);
}

// Only the four expected files, each exactly once.
const xmlDir = resolve(values["xml-dir"]);
const byDigest = new Map();
for (const name of readdirSync(xmlDir).filter((file) => file.toLowerCase().endsWith(".xml")).sort()) {
  const bytes = readFileSync(join(xmlDir, name));
  byDigest.set(sha256(bytes), bytes);
}
const documents = SOURCES.map((source) => {
  const bytes = byDigest.get(source.sha256);
  if (!bytes) stop(`Missing the RIS file for ${source.law} (SHA-256 ${source.sha256.slice(0, 12)}…, ${source.path}).`);
  return { document: parseLegalDocMl(bytes.toString("utf8")), sha256: source.sha256 };
});

const norms = JSON.parse(readFileSync(join(BASE, "norms.json"), "utf8"));
const markers = buildEliMarkers(
  RELEASE,
  norms.map(({ key, fundstelle, quote }) => ({ key, fundstelle, ...(quote ? { quote } : {}) })),
  documents,
);
const validate = createValidators(join(ROOT, "schemas"))("eli-markers");
if (!validate(markers)) stop(`The markers do not match their schema: ${describeErrors(validate.errors).join("; ")}`);
if (markers.summary.quoteNotFound > 0) stop(`${markers.summary.quoteNotFound} quotes are not in their matched element: a person should look first.`);

const s = markers.summary;
const matched = s.exactParagraph + s.exactAbsatz + s.coarserMatch;
const laws = SOURCES.map((source) => {
  const doc = documents.find((d) => d.sha256 === source.sha256).document;
  return `${source.law} (\`${doc.expressionEli.replace("https://www.ris.bund.de/eli/bund/", "")}\`)`;
}).join(", ");
const changelog = `# Release ${RELEASE}

Datenstand ${KNOWN_AT} · Grundlage: Release 0.2.0 (Graph unverändert) und amtliche RIS-Dateien (Entscheidung E27)

- **Graph unverändert:** ${baseManifest.counts.concepts} Begriffe, ${baseManifest.counts.norms} Normen, ${baseManifest.counts.relations} Verbindungen; \`concepts.json\`, \`norms.json\`, \`relations.json\`, Modellbewertungen, Fachstatus, \`sources.json\` und \`review.json\` sind byte-gleich mit 0.2.0 (\`diff-from-0.2.0.json\` ist leer). Der Gesetzeswortlaut stammt weiter aus gesetze-im-internet.de vom 2. Dezember 2026.
- **Neu: \`eli-markers.json\`.** Für ${matched} von ${s.norms} Normen nennt die Datei die Fassung (ELI) und das Element (\`art-z…\`, \`art-z…_abs-z…\`) in der amtlichen RIS-Datei sowie deren SHA-256: ${s.exactParagraph} genau auf den Paragraphen, ${s.exactAbsatz} genau auf den Absatz, ${s.coarserMatch} auf das umfassende Element. Bei allen ${s.quoteFound} geprüften Zitaten steht der Wortlaut in genau diesem Element.
- **Quellen:** ${laws}. Die übrigen ${s.unresolved} Normen betreffen Gesetze, die RIS am 10.12.2026 nicht in aktueller Fassung anbietet (unter anderem SGB I, SGB III, SGB X).
- **\`eli\` in \`norms.json\` bleibt \`unresolved\`.** Wie eine ELI für eine einzelne Vorschrift geschrieben wird, ist noch nicht festgelegt; bis dahin stehen Kennungen nur in \`eli-markers.json\`.
- **Grenzen:** Das RIS-Portal ist in der Testphase. Eine RIS-Datei belegt eine Fassung, nicht ihre Geltung an einem Stichtag. Ein Marker ist eine Adresse mit Zitatprüfung, keine Fachprüfung.
- **Fachleute haben noch keine Verbindung geprüft.** Der Fachstatus aller Verbindungen ist „offen“.
`;
const rights = `${readFileSync(join(BASE, "RIGHTS.md"), "utf8").trimEnd()}
- ELI-Kennungen, Element-Kennungen und SHA-256-Prüfsummen in \`eli-markers.json\` beziehen sich auf amtliche Werke (§ 5 Abs. 1 UrhG) aus dem Rechtsinformationsportal des Bundes (NeuRIS); Nutzung nach § 4 Abs. 1 und § 2 Abs. 5 DNG (Entscheidung E27). Die Datei enthält keinen Gesetzestext.
`;

const files = Object.fromEntries(COPIED.map((name) => [name, readFileSync(join(BASE, name))]));
files["eli-markers.json"] = json(markers);
files["diff-from-0.2.0.json"] = json({ from: "0.2.0", to: RELEASE, added: [], removed: [], changed: [] });
files["CHANGELOG.md"] = changelog;
files["RIGHTS.md"] = rights;
const manifest = {
  format: baseManifest.format,
  release: RELEASE,
  domain: baseManifest.domain,
  knownAt: KNOWN_AT,
  license: baseManifest.license,
  counts: baseManifest.counts,
  files: Object.fromEntries(Object.keys(files).sort().map((name) => [name, `sha256:${sha256(files[name])}`])),
  derived: baseManifest.derived,
  changes: "CHANGELOG.md",
  diff: "diff-from-0.2.0.json",
};

// Replace only an earlier build of this release; anything else is refused.
if (existsSync(OUT)) {
  const earlier = existsSync(join(OUT, "manifest.json")) ? JSON.parse(readFileSync(join(OUT, "manifest.json"), "utf8")) : null;
  const names = readdirSync(OUT);
  if (earlier?.release !== RELEASE || !names.every((name) => name === "manifest.json" || Object.hasOwn(earlier.files, name))) {
    stop("data/releases/0.3.0 exists and is not an earlier build of this release; nothing was written.");
  }
  rmSync(OUT, { recursive: true, force: true });
}
mkdirSync(OUT, { recursive: true });
for (const [name, content] of Object.entries(files)) writeFileSync(join(OUT, name), content);
writeFileSync(join(OUT, "manifest.json"), json(manifest));
console.log(`Release ${RELEASE}: graph of 0.2.0, ELI markers for ${matched} of ${s.norms} norms (quotes found ${s.quoteFound}) → data/releases/0.3.0`);
