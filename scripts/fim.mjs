#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
// npm run fim -- <command>: work with FIM data on your own computer. Downloads
// go to local/fim, which Git ignores: the rights to publish them are not
// settled (decision E25). Guide: docs/integrations/fim.md
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { checkFimReference, FIM_GOLD, LEIKA_URN, readLeikaCodeList } from "../packages/fim/dist/index.js";
import { codeListUrl, confirmed, downloadServices, get, XREPOSITORY, XREPOSITORY_TERMS, robotsAllow } from "./fim-sources.mjs";

const HELP = `npm run fim -- <Befehl>

Ohne Internet:
  norms [Suchtext]      Normen des Releases mit ihrem Schlüssel, z. B. norms "§ 60"
  show <Schlüssel>      FIM-Leistungen, die eine Norm als Rechtsgrundlage nennen, z. B. show sgb1_60
  link                  Leistungen aus local/fim/services.json mit den Normen verknüpfen
  check                 Schlüssel und Namen der Links mit der amtlichen Liste vergleichen

Mit Internet:
  codelist              amtliche Liste der Schlüssel und Namen laden (XRepository)
  services              Leistungen mit Rechtsgrundlagen laden (FIM-Portal);
                        nur von Menschen in einem Terminal, nicht durch KI-Agenten

Optionen:
  --dir <Ordner>        Ordner für lokale Daten (Standard: local/fim)
  --release <x.y.z>     Release (Standard: 0.1.0)
  --version <JJJJMMTT>  Fassung der amtlichen Liste (Standard: 20260703)

show und check nutzen ohne eigene Links die drei Beispiele des Projekts.`;

/** Set by coding agents. The terminal check below is the main barrier. */
const AGENT_VARIABLES = ["CLAUDECODE", "CODEX_SANDBOX", "GEMINI_CLI", "CURSOR_AGENT", "AI_AGENT"];

const root = fileURLToPath(new URL("../", import.meta.url));
class UserError extends Error {}
const stop = (message) => { throw new UserError(message); };

function readJson(path) {
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch {
    return stop(`Die Datei ${path} fehlt oder ist kein gültiges JSON.`);
  }
}

/** Replaces a file only once the new one is complete. */
function save(path, content) {
  writeFileSync(`${path}.part`, content);
  renameSync(`${path}.part`, path);
}

async function main() {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: {
    dir: { type: "string", default: join(root, "local", "fim") },
    release: { type: "string", default: "0.1.0" },
    version: { type: "string", default: "20260703" },
    help: { type: "boolean", short: "h" },
  } });
  const [command, argument, ...rest] = positionals;
  if (values.help || !command) return console.log(HELP);
  if (rest.length > 0) stop("Zu viele Angaben. Suchtext mit Leerzeichen bitte in Anführungszeichen setzen.");
  if (!/^\d+\.\d+\.\d+$/.test(values.release)) stop("Ein Release heißt zum Beispiel 0.1.0.");
  const file = (name) => join(values.dir, name);
  /** Paths as a person would type them. */
  const shown = (name) => relative(process.cwd(), file(name)) || ".";
  const today = () => new Date().toISOString().slice(0, 10);
  const norms = () => readJson(join(root, "data", "releases", values.release, "norms.json"));
  const links = () => {
    const own = existsSync(file("links.json"));
    const data = readJson(own ? file("links.json") : join(root, "data", "links", "fim-beispiele.json"));
    if (data.release !== values.release) stop(`Die Links gehören zu Release ${data.release}, nicht zu ${values.release}.`);
    return { ...data, origin: own ? "eigene Links" : "drei Beispiele des Projekts" };
  };

  switch (command) {
    case "norms": {
      const text = (argument ?? "").toLocaleLowerCase("de");
      const found = norms().filter((n) => [n.key, n.fundstelle, n.title ?? ""].some((value) => value.toLocaleLowerCase("de").includes(text)));
      for (const n of found) console.log(`${n.key.padEnd(18)} ${n.fundstelle}${n.title ? ` – ${n.title}` : ""}${n.url ? `\n${" ".repeat(19)}${n.url}` : ""}`);
      return console.log(`\n${found.length} ${found.length === 1 ? "Norm" : "Normen"}${text ? " gefunden" : ""} in Release ${values.release}.`);
    }
    case "show": {
      const norm = norms().find((n) => n.key === argument) ?? stop("Diese Norm gibt es im Release nicht. Schlüssel finden: npm run fim -- norms <Suchtext>");
      const data = links();
      const found = data.links.flatMap((link) => link.norms.filter((n) => n.normKey === norm.key).map((n) => ({ ...link, inRange: n.inRange })));
      console.log(`${norm.fundstelle} (${data.origin}, abgerufen am ${data.retrievedAt})\n`);
      for (const link of found) {
        const status = link.releaseStatus === FIM_GOLD ? "gold" : link.releaseStatus == null ? "unbekannt" : `Code ${link.releaseStatus}`;
        console.log(`  ${link.name}\n    Schlüssel ${link.key}, Status: ${status}${link.inRange ? ", im genannten Bereich" : ""}\n    ${link.url}`);
      }
      return console.log(found.length > 0
        ? "\nFIM nennt diesen Paragraphen als Rechtsgrundlage. Das bedeutet keinen Anspruch und ist keine Fachprüfung."
        : "Keine Verknüpfung in diesen Daten. Das heißt nicht, dass es keine Leistung gibt.");
    }
    case "link": {
      if (!existsSync(file("services.json"))) stop(`${shown("services.json")} fehlt. Laden mit: npm run fim -- services`);
      execFileSync(process.execPath, [join(root, "scripts", "link-fim.mjs"), "--services", file("services.json"), "--release", values.release, "--out", `${file("links.json")}.part`], { cwd: root, stdio: ["ignore", "ignore", "inherit"] });
      renameSync(`${file("links.json")}.part`, file("links.json"));
      const { counts } = readJson(file("links.json"));
      return console.log(`${counts.linkedServices} von ${counts.services} Leistungen passen zu ${counts.linkedNorms} Normen. ${counts.unreadLines} Angaben waren nicht eindeutig oder betreffen andere Gesetze.\nGespeichert in ${shown("links.json")}. Ansehen: npm run fim -- show <Schlüssel>`);
    }
    case "codelist": {
      const url = codeListUrl(values.version);
      const robots = await get(`${XREPOSITORY}/robots.txt`, { allow404: true });
      if (robots !== null && !robotsAllow(robots, new URL(url).pathname)) stop("XRepository erlaubt diesem Programm den Abruf nicht (robots.txt).");
      const answer = await get(url);
      const { version, records } = readLeikaCodeList(answer, { url, retrievedAt: today() });
      if (version !== values.version) stop("Die Liste hat eine andere Fassung als gewünscht.");
      const sha256 = createHash("sha256").update(answer).digest("hex");
      mkdirSync(values.dir, { recursive: true });
      save(file("codelist.json"), answer);
      save(file("codelist-source.json"), `${JSON.stringify({ url, retrievedAt: today(), sha256, publisher: "GK_FIM, über XRepository (KoSIT)", terms: XREPOSITORY_TERMS }, null, 2)}\n`);
      return console.log(`${records.length} Leistungen, Fassung ${version}, SHA-256 ${sha256}\nGespeichert in ${shown("")}.\nHerausgeber: GK_FIM. Die Liste darf unverändert und mit Hinweis auf den Urheber genutzt werden. Sie auf anderen Servern für Dritte zu speichern, braucht vorher eine schriftliche Genehmigung.\nBedingungen: ${XREPOSITORY_TERMS}`);
    }
    case "check": {
      if (!existsSync(file("codelist.json"))) stop(`${shown("codelist.json")} fehlt. Laden mit: npm run fim -- codelist`);
      const source = readJson(file("codelist-source.json"));
      const answer = readFileSync(file("codelist.json"), "utf8");
      if (createHash("sha256").update(answer).digest("hex") !== source.sha256) stop("Die amtliche Liste wurde nach dem Laden verändert. Bitte neu laden.");
      const { version, records } = readLeikaCodeList(answer, source);
      const byKey = new Map(records.map((record) => [record.id, [record]]));
      const data = links();
      const counts = { confirmed: 0, other_name: 0, not_in_file: 0, ambiguous: 0 };
      for (const link of data.links) {
        const check = checkFimReference({ kind: "service", namespace: null, id: link.key, version: null, name: link.name }, byKey.get(link.key) ?? []);
        counts[check.result] += 1;
        if (check.result === "other_name") console.log(`Anderer Name: ${link.key}\n  Link:  ${link.name}\n  Liste: ${check.record.name}`);
        if (check.result === "not_in_file") console.log(`Nicht in der Liste: ${link.key} ${link.name}`);
      }
      console.log(`${data.origin}, verglichen mit ${LEIKA_URN}_${version}:\n${counts.confirmed} von ${data.links.length} bestätigt, ${counts.other_name} mit anderem Namen, ${counts.not_in_file} nicht in der Liste.${counts.other_name > 0 ? "\nEin anderer Name kann auch eine Umbenennung oder eine andere Fassung bedeuten. Bitte von Hand prüfen." : ""}\nDas prüft nur Schlüssel und Namen. Die Verknüpfung mit der Norm prüft es nicht.`);
      if (counts.confirmed !== data.links.length) process.exitCode = 2;
      return;
    }
    case "services": {
      if (!process.stdin.isTTY || !process.stdout.isTTY || AGENT_VARIABLES.some((name) => process.env[name]))
        stop("Dieser Befehl ist nur für Menschen in einem eigenen Terminal. Das FIM-Portal schließt KI-Agenten in seiner robots.txt aus.");
      console.log(`Lädt Leistungen mit Rechtsgrundlagen im Sozialgesetzbuch und im Sozialgerichtsgesetz aus der öffentlichen Schnittstelle von fimportal.de.

- Das FIM-Portal schließt KI-Agenten aus. Dieser Befehl ist nur für Menschen.
- Wir haben keine Lizenz für diese Daten gefunden. Bitte nur lokal nutzen und nicht veröffentlichen.
  Ob Ihre Nutzung erlaubt ist, müssen Sie selbst klären, am besten mit der FITKO.
- Gespeichert werden nur Schlüssel, Name, Rechtsgrundlage und Status, in ${shown("services.json")}.
- Das dauert mehrere Sekunden: Zwischen den Seiten wartet das Programm.
`);
      if (!await confirmed("Ich bin ein Mensch und möchte die Daten laden. Zum Starten „ja“ eingeben: ")) return console.log("Nichts geladen.");
      const items = await downloadServices({ onPage: ({ query, read, total }) => console.log(`${query}: ${read} von ${total}`) });
      mkdirSync(values.dir, { recursive: true });
      save(file("services.json"), `${JSON.stringify({ retrievedAt: today(), items }, null, 1)}\n`);
      return console.log(`${items.length} Leistungen gespeichert. Weiter mit: npm run fim -- link`);
    }
    default:
      stop(`Diesen Befehl gibt es nicht.\n\n${HELP}`);
  }
}

try {
  await main();
} catch (error) {
  // Network errors can name addresses and settings of this computer, so only their kind is shown.
  const known = error instanceof UserError || /^(Der|Die|Das|Eine) /.test(error.message) || error.code?.startsWith("ERR_PARSE_ARGS");
  console.error(known ? error.message
    : error.name === "TimeoutError" ? "Der Server hat nicht rechtzeitig geantwortet."
      : error instanceof TypeError && error.message === "fetch failed" ? "Keine Verbindung, oder der Server leitet auf eine andere Adresse um."
        : /^(This is not|The code list|A FIM)/.test(error.message) ? `Die amtliche Liste hat nicht das erwartete Format: ${error.message}`
          : `Unerwarteter Fehler (${error.name}).`);
  process.exitCode = 1;
}
