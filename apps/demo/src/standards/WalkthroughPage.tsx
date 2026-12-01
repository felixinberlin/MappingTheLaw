// SPDX-License-Identifier: Apache-2.0
// Interactive walkthrough explorer for #standards/durchlauf:
// shows why every standard exists, how the 5 synthetic personas voted and reasoned,
// and offers direct downloads for the 34 test ballots and all standard exports.

import { useState } from "preact/hooks";
import walkthrough from "virtual:synthetic-walkthrough";

type WalkthroughDownload = (typeof walkthrough.downloadList)[number];

type FilterKey = "all" | "fachlich_bestaetigt" | "strittig" | "korrektur_vorgeschlagen" | "fachlich_abgelehnt" | "offen";

const STATUS_MARKS: Readonly<Record<string, string>> = {
  fachlich_bestaetigt: "✓",
  strittig: "◐",
  korrektur_vorgeschlagen: "✎",
  fachlich_abgelehnt: "✕",
  offen: "●",
};

function DownloadLink({ item }: { item: WalkthroughDownload }) {
  const kb = item.bytes >= 1024 ? `${(item.bytes / 1024).toFixed(1)} kB` : `${item.bytes} B`;
  return (
    <a class="walkthrough-dl" href={`./${item.path}`} download={item.fileName}>
      {item.label} <span class="muted">({kb})</span>
    </a>
  );
}

export function WalkthroughPage() {
  const [filter, setFilter] = useState<FilterKey>("all");
  const filtered = filter === "all"
    ? walkthrough.relations
    : walkthrough.relations.filter((rel) => rel.status === filter);
  const [selectedId, setSelectedId] = useState<string>(walkthrough.relations[0]?.id ?? "");
  const active = filtered.find((rel) => rel.id === selectedId) ?? filtered[0] ?? walkthrough.relations[0]!;
  const dl = walkthrough.downloads;

  const filters: { key: FilterKey; label: string; count: number }[] = [
    { key: "all", label: "Alle", count: walkthrough.relations.length },
    { key: "fachlich_bestaetigt", label: "Bestätigt", count: walkthrough.statusCounts.fachlich_bestaetigt },
    { key: "strittig", label: "Strittig", count: walkthrough.statusCounts.strittig },
    { key: "korrektur_vorgeschlagen", label: "Korrektur", count: walkthrough.statusCounts.korrektur_vorgeschlagen },
    { key: "fachlich_abgelehnt", label: "Abgelehnt", count: walkthrough.statusCounts.fachlich_abgelehnt },
    { key: "offen", label: "Offen / Veraltet", count: walkthrough.statusCounts.offen },
  ];

  const onFilterChange = (next: FilterKey) => {
    setFilter(next);
    const nextList = next === "all"
      ? walkthrough.relations
      : walkthrough.relations.filter((rel) => rel.status === next);
    if (nextList[0] && !nextList.some((r) => r.id === selectedId)) {
      setSelectedId(nextList[0].id);
    }
  };

  return (
    <div class="walkthrough-page">
      <p class="lead">
        Vom erweiterten Graphen über {walkthrough.totalVotes} Stimmzettel der fünf Testpersonen bis in alle Standardformate —
        zum Ansehen und Herunterladen.
      </p>
      <p class="note">
        Alle {walkthrough.personas.length} Prüfpersonen, {walkthrough.totalVotes} Stimmen und{" "}
        {walkthrough.relations.length} Verbindungen in diesem Gesamtdurchlauf sind erfundene Testdaten (Stand{" "}
        {walkthrough.knownAt}). Release 0.1.0 bleibt davon unberührt offen.
      </p>

      <section aria-labelledby="wt-personas-heading">
        <h2 id="wt-personas-heading">1. Fachstimmen, Begründungen und Enthaltungsregel</h2>
        <p>
          Jeder Stimmzettel wurde über <code>@mappingthelaw/vote-form/draft</code> erzeugt und gegen das Stimmschema geprüft.
          Meistens stimmen die Testrollen überein ({walkthrough.statusCounts.fachlich_bestaetigt} bestätigte Aussagen);
          wo sie widersprechen, eingrenzen oder abwarten, bleiben Beleg und Begründung sichtbar:
        </p>

        <ul class="walkthrough-personas">
          {walkthrough.personas.map((persona) => (
            <li key={persona.id}>
              <strong>{persona.label}</strong> ({persona.roleLabel} · {persona.statusLabel})
            </li>
          ))}
        </ul>

        <div class="walkthrough-filters" role="group" aria-label="Verbindungen nach Fachstatus filtern">
          {filters.map((entry) => (
            <button
              key={entry.key}
              type="button"
              class="walkthrough-filter-btn"
              aria-pressed={filter === entry.key}
              onClick={() => onFilterChange(entry.key)}
            >
              {entry.label} ({entry.count})
            </button>
          ))}
        </div>

        <div class="walkthrough-select-row">
          <label for="walkthrough-relation">Verbindung auswählen:</label>
          <select
            id="walkthrough-relation"
            value={active.id}
            onChange={(event) => setSelectedId(event.currentTarget.value)}
          >
            {filtered.map((rel) => (
              <option key={rel.id} value={rel.id}>
                {STATUS_MARKS[rel.status] ?? "●"} [{rel.statusLabel}] {rel.subjectLabel} → {rel.predicateLabel} → {rel.objectLabel}
              </option>
            ))}
          </select>
        </div>

        <article class="walkthrough-box" aria-live="polite">
          <div class="standards-card-head">
            <h3>{active.subjectLabel} → {active.predicateLabel} → {active.objectLabel}</h3>
            <span class="standards-badge">{STATUS_MARKS[active.status]} {active.statusLabel}</span>
          </div>

          <dl class="standards-meta">
            <div><dt>Enthaltungsregel</dt><dd>{active.abstainMessage}</dd></div>
            <div><dt>Geltungszeitraum</dt><dd>{active.applicabilityLabel}</dd></div>
            <div><dt>Belegstatus</dt><dd>{active.evidenceStatus === "geprueft" ? "geprüft" : "ausstehend"}</dd></div>
            <div>
              <dt>Fundstellen</dt>
              <dd>{active.evidence.map((e) => `${e.fundstelle} (${e.kind})`).join(" · ")}</dd>
            </div>
            <div>
              <dt>Modelle</dt>
              <dd>{active.modelsSummary}{active.modelsDisagree ? " · Modelle uneinig" : ""}</dd>
            </div>
            {active.hasDriftAlert && (
              <div><dt>Fassungs-Hinweis</dt><dd>Geänderte SGB-II-Fassung betrifft diese Norm (§ 15a / § 22 SGB II).</dd></div>
            )}
          </dl>

          <h4>Abgegebene Teststimmen ({active.votes.length})</h4>
          {active.votes.length === 0 ? (
            <p class="muted">
              {active.isNormLink
                ? "Für Normverknüpfungen (governed_by) gibt es im Demo-Formular noch keine Stimmenabgabe; der Fachstatus bleibt deshalb offen."
                : "Noch keine Fachstimmen abgegeben — diese Verbindung steht weiterhin auf der Prüfliste."}
            </p>
          ) : (
            <ul class="walkthrough-vote-list">
              {active.votes.map((vote) => (
                <li key={vote.id} class="walkthrough-vote-item">
                  <div class="walkthrough-vote-head">
                    <strong>{vote.personaLabel}</strong> ({vote.roleLabel}) · <span>{vote.choiceLabel}</span>
                    {vote.state !== "gezählt" && <span class="standards-inline-tag">{vote.state}</span>}
                    {vote.confidence && <span class="standards-inline-tag">Sicherheit: {vote.confidence}</span>}
                  </div>
                  <p>{vote.comment}</p>
                  {vote.scopeNote && <p class="muted"><strong>Eingrenzung:</strong> {vote.scopeNote}</p>}
                  {vote.alternativePredicateLabel && (
                    <p class="muted"><strong>Vorgeschlagene Beziehung:</strong> {vote.alternativePredicateLabel}</p>
                  )}
                  {vote.fundstelle && (
                    <p class="muted"><strong>Beleg:</strong> {vote.fundstelle} (Stand {vote.quellenstand})</p>
                  )}
                </li>
              ))}
            </ul>
          )}

          {active.sampleVoteJson && (
            <details>
              <summary>Stimmzettel-JSON aus <code>@mappingthelaw/vote-form/draft</code> ansehen</summary>
              <pre class="walkthrough-pre">{active.sampleVoteJson}</pre>
            </details>
          )}

          <p class="walkthrough-links-inline">
            <DownloadLink item={dl.votes} /> · <DownloadLink item={dl.prov} />
          </p>
        </article>
      </section>

      <section aria-labelledby="wt-standards-heading">
        <h2 id="wt-standards-heading">2. Warum jeder Standard? Was mit dem Prüfstand passiert</h2>
        <p>
          Jeder Standard übernimmt genau eine Aufgabe, ohne eigene fachliche Urteile zu erfinden:
        </p>

        <div class="walkthrough-grid">
          <article class="walkthrough-box">
            <div class="standards-card-head">
              <h3>S4 · ELI, LegalDocML.de &amp; NeuRIS</h3>
              <a href="#standards/s4">Erklärung</a>
            </div>
            <p><strong>Warum:</strong> Fundstellen an amtlichen Gesetzestexten festmachen und Fassungsänderungen erkennen, bevor alte Urteile still weiterlaufen.</p>
            <p>
              <strong>Im Durchlauf:</strong> {walkthrough.eli.resolved} von {walkthrough.eli.total} Normen im Korpus aufgelöst
              ({walkthrough.eli.exactParagraph} Paragraphen, {walkthrough.eli.exactAbsatz} Absätze, {walkthrough.eli.coarserMatch} gröber via GrusiGV).
              Die {walkthrough.eli.unresolved} SGB-I-Normen bleiben ausdrücklich <code>unresolved</code>.
              Der SGB-II-Fassungsvergleich erkennt {walkthrough.sgb2Diff.addedArticles.join(", ")}, Überschriftänderung ({walkthrough.sgb2Diff.headingChanges.map((h) => `${h.number}: ${h.before} → ${h.after}`).join("; ")})
              und Absatzverschiebungen → {walkthrough.sgb2Diff.affectedCount} betroffene Verbindungen markiert; {walkthrough.bsgLinks.length} BSG-Entscheidungen per <code>normenkette</code> verknüpft.
            </p>
            <p><DownloadLink item={dl.eliDiff} /></p>
          </article>

          <article class="walkthrough-box">
            <div class="standards-card-head">
              <h3>S5 &amp; S6 · JSON-LD, RDF &amp; SKOS</h3>
              <a href="#standards/s5">S5</a>
            </div>
            <p><strong>Warum:</strong> Einfache Kanten würden den Prüfstand verlieren. Als <code>rdf:Statement</code> trägt jede Verbindung Richtung, Zeitraum, Belege und Fachstatus mit.</p>
            <p>
              <strong>Im Durchlauf:</strong> {walkthrough.gates.rdfTriples} RDF-Tripel identisch in JSON-LD, Turtle und N-Triples;
              SKOS-Begriffsauszug ohne Prüffehler ({walkthrough.gates.skosFindings} Befunde).
            </p>
            <p>
              <DownloadLink item={dl.graphJson} /> · <DownloadLink item={dl.graphTtl} /> ·{" "}
              <DownloadLink item={dl.graphNt} /> · <DownloadLink item={dl.skos} />
            </p>
          </article>

          <article class="walkthrough-box">
            <div class="standards-card-head">
              <h3>S7 &amp; S8 · SHACL &amp; SPARQL</h3>
              <a href="#standards/s8">S8</a>
            </div>
            <p><strong>Warum:</strong> SHACL prüft automatisch formale Pflichtfelder; SPARQL erzeugt prüfbare Arbeitslisten je Fachstatus und Norm.</p>
            <p>
              <strong>Im Durchlauf:</strong> Alle {walkthrough.gates.rdfTriples} Graph-Tripel bestehen <code>release.shapes.ttl</code>;{" "}
              <code>status-summary.rq</code> findet im Durchlauf alle fünf Ausprägungen von <code>expertStatus</code>:
            </p>
            <table class="walkthrough-table">
              <thead>
                <tr><th scope="col">Fachstatus</th><th scope="col">Belegstand</th><th scope="col">Anzahl</th></tr>
              </thead>
              <tbody>
                {walkthrough.statusSummaryRows.map((row) => (
                  <tr key={`${row.expertStatus}-${row.evidenceStatus}`}>
                    <td><code>{row.expertStatus}</code></td>
                    <td><code>{row.evidenceStatus}</code></td>
                    <td>{row.count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </article>

          <article class="walkthrough-box">
            <div class="standards-card-head">
              <h3>S9 · Herkunft mit PROV-O</h3>
              <a href="#standards/s9">Erklärung</a>
            </div>
            <p><strong>Warum:</strong> Nachvollziehen, welche Rolle wann auf welchem Digest abgestimmt hat — und veraltete Stimmen sichtbar behalten, statt sie zu löschen.</p>
            <p>
              <strong>Im Durchlauf:</strong> {walkthrough.gates.provVotes} synthetische Stimmen samt {walkthrough.staleVotesCount} veralteten Stimmen
              und {walkthrough.hintVotesCount} Gast-Hinweis bestehen <code>votes.shapes.ttl</code> (als <code>mtl:synthetic true</code> gekennzeichnet).
            </p>
            <details>
              <summary>Auszug aus der PROV-O-Datei ansehen</summary>
              <pre class="walkthrough-pre">{walkthrough.excerpts.prov}</pre>
            </details>
            <p><DownloadLink item={dl.prov} /></p>
          </article>

          <article class="walkthrough-box">
            <div class="standards-card-head">
              <h3>S2 · Begriffszuordnungen (SSSOM 1.0)</h3>
              <a href="#standards/s2">Erklärung</a>
            </div>
            <p><strong>Warum:</strong> Zuordnungen zu fremden Vokabularen zwischen Vorschlägen (<code>skos:closeMatch</code>) und geprüften Entsprechungen (<code>skos:exactMatch</code>) trennen.</p>
            <p><strong>Im Durchlauf:</strong> {walkthrough.gates.sssomLinks} Zuordnungen im Round-Trip geprüft — <code>exactMatch</code> nur mit benannter Prüfperson.</p>
            <p><DownloadLink item={dl.sssom} /></p>
          </article>

          <article class="walkthrough-box">
            <div class="standards-card-head">
              <h3>S10 · CPSV-AP 3.1.0 &amp; CCCEV 2.1.0</h3>
              <a href="#standards/s10">Erklärung</a>
            </div>
            <p><strong>Warum:</strong> Leistungsbeschreibungen und Nachweisanforderungen europaweit austauschen — ohne ungeprüfte Graphkanten still zu behördlichen Pflichten zu erklären.</p>
            <p>
              <strong>Im Durchlauf:</strong> {walkthrough.gates.cpsvEmitted} Leistung nach CPSV-AP ausgegeben; CCCEV übernimmt{" "}
              {walkthrough.gates.cccevEmitted} bestätigte Anforderung und weist {walkthrough.gates.cccevSkipped} strittige ab (<code>{walkthrough.gates.cccevBlockedCode}</code>).
            </p>
            <details>
              <summary>Auszug aus der CCCEV-Datei ansehen</summary>
              <pre class="walkthrough-pre">{walkthrough.excerpts.cccev}</pre>
            </details>
            <p><DownloadLink item={dl.cpsv} /> · <DownloadLink item={dl.cccev} /></p>
          </article>

          <article class="walkthrough-box">
            <div class="standards-card-head">
              <h3>S11 · Neo4j Cypher &amp; CSV</h3>
              <a href="#standards/s11">Erklärung</a>
            </div>
            <p><strong>Warum:</strong> Graphdaten in Neo4j und Tabellenprogrammen auswerten, ohne dass <code>expertStatus</code> hinter <code>modelScore</code> verschwindet.</p>
            <p><strong>Im Durchlauf:</strong> Idempotentes <code>MERGE</code>-Skript und drei CSV-Tabellen samt Stichtag und Fachstatus.</p>
            <details>
              <summary>Auszug aus dem Cypher-Export ansehen</summary>
              <pre class="walkthrough-pre">{walkthrough.excerpts.cypher}</pre>
            </details>
            <p><DownloadLink item={dl.cypher} /> · <DownloadLink item={dl.csv} /></p>
          </article>

          <article class="walkthrough-box">
            <div class="standards-card-head">
              <h3>S3, S12 &amp; S14 · Katalog &amp; Regelschranke</h3>
              <a href="#standards/s14">S14</a>
            </div>
            <p><strong>Warum:</strong> Auffindbarkeit mit echten Prüfsummen (DCAT-AP.de / schema.org) und strenge 5-Punkte-Sperre vor ausführbaren Rechtsregeln (LegalRuleML).</p>
            <p>
              <strong>Im Durchlauf:</strong> DCAT-AP.de verknüpft JSON-LD, Turtle und N-Triples mit SHA-256-Prüfsummen; die LegalRuleML-Schranke
              gibt {walkthrough.gates.legalRuleMlEligible} von {walkthrough.gates.legalRuleMlTotal} SGB-Verbindungen frei, bis juristisch freigegebene Regelformen vorliegen.
            </p>
            <p>
              <DownloadLink item={dl.dcat} /> · <DownloadLink item={dl.schemaOrg} /> · <DownloadLink item={dl.legalRuleMl} />
            </p>
          </article>
        </div>
      </section>

      <section aria-labelledby="wt-downloads-heading">
        <h2 id="wt-downloads-heading">3. Alle erzeugten Dateien des Durchlaufs</h2>
        <p>Alle {walkthrough.downloadList.length} Dateien stammen aus demselben synthetischen Lauf und lassen sich lokal mit SHACL oder RDFLib gegenprüfen:</p>
        <ul class="walkthrough-downloads">
          {walkthrough.downloadList.map((item) => (
            <li key={item.fileName}>
              <DownloadLink item={item} /> — <code>{item.fileName}</code>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
