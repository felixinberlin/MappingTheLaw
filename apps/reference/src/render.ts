// SPDX-License-Identifier: Apache-2.0
import { formatDate, PREDICATES, validityText } from "@mappingthelaw/package-text";
import type { AbstentionDecision } from "@mappingthelaw/core";
import { fictionalJobcenter, practiceChecklist, type PracticeQuestion } from "./fictional.ts";
import { mitwirkungQuestion, type ReferenceRelease } from "./mitwirkung.ts";

type Connection = ReturnType<typeof mitwirkungQuestion>[number];
type Citation = Connection["citations"][number];
type AbstentionReason = Extract<AbstentionDecision, { abstain: true }>["reason"];

const statusLabels: Record<AbstentionReason, string> = {
  offen: "Fachprüfung offen",
  strittig: "Fachlich strittig",
  fachlich_abgelehnt: "Fachlich abgelehnt",
  korrektur_vorgeschlagen: "Korrektur vorgeschlagen",
  fachstatus_fehlt: "Fachstatus fehlt",
  fassung_geaendert: "Fassung geändert",
};

const citationKinds: Record<NonNullable<Citation["kind"]>, string> = {
  model_cited: "Von Sprachmodellen genannte Fundstelle",
  concept_norm: "Normverweis aus dem Graphen",
  authored: "Hinterlegte Fundstelle",
};

function escapeHtml(value: string) {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;").replaceAll("'", "&#39;");
}

function date(value: string) {
  return `<time datetime="${escapeHtml(value)}">${escapeHtml(formatDate(value))}</time>`;
}

function requirement(subject: string, object: string) {
  return PREDICATES.requires.sentence.replace("{s}", () => subject).replace("{o}", () => object);
}

function citation(item: Citation) {
  const label = escapeHtml(item.fundstelle);
  const source = item.url?.startsWith("https://")
    ? `<a href="${escapeHtml(item.url)}">${label}</a>` : label;
  return `<li>
    <span>${source}</span>
    ${item.kind ? `<span class="meta">${citationKinds[item.kind]}</span>` : ""}
    <span class="meta">${item.quellenstand ? `Quellenstand ${date(item.quellenstand)}` : "Quellenstand fehlt"}</span>
    ${item.newerSourceDate ? `<span class="warning"><strong>Neuerer Quellenstand im Release</strong> ${date(item.newerSourceDate)}</span>` : ""}
  </li>`;
}

function connection(entry: Connection) {
  const { expertDecision, citations } = entry;
  const olderSource = citations.some(({ newerSourceDate }) => newerSourceDate);
  const status = expertDecision.abstain ? statusLabels[expertDecision.reason] : "Fachlich bestätigt";
  return `<details class="connection">
    <summary>
      <span class="connection-label">${escapeHtml(entry.object)}</span>
      <span class="meta">${status}${olderSource ? ' · <span class="warning">Älterer Quellenstand</span>' : ""}</span>
    </summary>
    <div class="connection-body">
      <p><strong>Verbindung im Graphen</strong><br>${escapeHtml(requirement(`„${entry.subject}“`, `„${entry.object}“`))}</p>
      ${expertDecision.abstain ? `<p>${escapeHtml(expertDecision.message)}</p>` : ""}
      <p class="meta">Geltung ${escapeHtml(validityText(entry.applicability))}</p>
      <p class="meta">${entry.evidenceStatus === "geprueft" ? "Belegprüfung abgeschlossen" : "Belegprüfung offen"}</p>
      ${citations.length ? `<ul class="citations">${citations.map(citation).join("")}</ul>` : "<p>Keine Fundstelle im Release erfasst.</p>"}
    </div>
  </details>`;
}

function answer(entries: readonly Connection[]) {
  const confirmed = entries.filter(({ canAnswer }) => canAnswer);
  const complete = confirmed.length === entries.length;
  const heading = complete ? "Fachlich bestätigte Antwort" : confirmed.length ? "Teilweise bestätigt" : "Antwort bleibt offen";
  return `<section class="answer" aria-labelledby="answer-title">
    <h2 id="answer-title">${heading}</h2>
    ${confirmed.length ? `<ul>${confirmed.map(({ subject, object }) =>
      `<li>${escapeHtml(requirement(`„${subject}“`, `„${object}“`))}</li>`).join("")}</ul>` : ""}
    ${complete ? "" : `
      <p>${confirmed.length ? "Für die übrigen Verbindungen fehlt" : "Für eine Antwort fehlt"} eine fachliche Bestätigung mit aktuellem Quellenstand.</p>
      <p>Bei Fragen zu deinem Bescheid hilft eine unabhängige Sozialberatungsstelle oder Erwerbslosenberatung vor Ort.</p>`}
  </section>`;
}

function example() {
  const practice = fictionalJobcenter();
  const content = practice.canAnswer ? `
    <p class="confirmed">Fachlich bestätigt</p>
    <p class="example-answer">${escapeHtml(requirement(practice.subject, practice.object))}</p>` : `
    <p>Antwort bleibt offen.</p>`;

  return `<aside class="example" aria-labelledby="example-title">
    <p class="test-data">Testdaten</p>
    <h2 id="example-title">Übungsfall im Jobcenter</h2>
    <p class="meta">Fiktives Jobcenter · ${practice.approvals} simulierte Zustimmungen</p>
    <div class="example-result">${content}</div>
    <ul class="citations">${practice.citations.map(citation).join("")}</ul>
    ${checklist()}
  </aside>`;
}

const RESULT_TEXT = { true: "vollständig", false: "nicht vollständig", unknown: "offen" } as const;

function openQuestion({ label, decides, part }: PracticeQuestion) {
  const note = decides === "result" ? "Diese Angabe kann allein das Ergebnis entscheiden."
    : decides === "part" && part ? `Diese Angabe kann „${part}“ entscheiden.` : "";
  return `<li>${escapeHtml(label)}${note ? `<span>${escapeHtml(note)}</span>` : ""}</li>`;
}

function checklist() {
  const { given, result, questions } = practiceChecklist();
  return `<section class="checklist" aria-labelledby="checklist-title">
      <h3 id="checklist-title">Was für den Übungsnachweis noch fehlt</h3>
      <p>Testregel: Ein Übungsnachweis ist vollständig mit Deckblatt, Abgabedatum und Unterschrift oder Stempel.
        Angegeben: ${given.map(escapeHtml).join(", ")}. Ergebnis: <strong>${RESULT_TEXT[result]}</strong>.</p>
      ${questions.length ? `<p>Noch zu klären, das Wichtigste zuerst:</p>
      <ol class="open-questions">${questions.map(openQuestion).join("")}</ol>` : ""}
    </section>`;
}

function header(siteNavigation: boolean) {
  return siteNavigation ? `<header class="topbar">
    <a class="brand" href="../">Mapping the Law</a>
    <nav class="site-nav" aria-label="Bereiche">
      <a href="../#paket">Verbindungen</a>
      <a href="../#beziehungsarten">Beziehungsarten</a>
      <a href="../#diagramm">Diagramm</a>
      <a href="../explorer/">Graph</a>
      <a href="../#fim">FIM</a>
      <a href="./" aria-current="page">Referenzanwendung</a>
      <a href="../#standards">Standards</a>
    </nav>
  </header>` : `<header class="reference-header">
    <div class="wrap header-inner">
      <span class="brand">Mapping the Law</span>
      <span class="meta">Referenzanwendung</span>
    </div>
  </header>`;
}

export interface ReferencePageOptions {
  siteNavigation?: boolean;
}

export function renderReference(release: ReferenceRelease, css: string, { siteNavigation = false }: ReferencePageOptions = {}) {
  const entries = mitwirkungQuestion(release);
  const { release: version, knownAt } = release.manifest;
  return `<!doctype html>
<html lang="de">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light dark">
  <title>Referenzanwendung · Mapping the Law</title>
  <style>${css}</style>
</head>
<body>
  ${header(siteNavigation)}
  <main class="wrap page-grid">
    <section class="question" aria-labelledby="question-title">
      <div class="release-meta">
        <strong>Release ${escapeHtml(version)}</strong>
        <span class="meta">Datenstand ${date(knownAt)}</span>
      </div>
      <h1 id="question-title">Was muss vor einer Versagung wegen fehlender Mitwirkung passieren?</h1>
      ${answer(entries)}
      <section class="connections" aria-labelledby="connections-title">
        <h2 id="connections-title">Verbindungen im Release</h2>
        ${entries.map(connection).join("")}
      </section>
    </section>
    ${example()}
  </main>
  <footer class="wrap reference-footer">
    Auszug aus Mapping the Law, Release ${escapeHtml(version)} ·
    <a href="https://creativecommons.org/licenses/by/4.0/deed.de">CC BY 4.0</a>
  </footer>
</body>
</html>
`;
}
