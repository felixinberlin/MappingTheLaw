// SPDX-License-Identifier: Apache-2.0
// German overview of what standards work today, what is missing, how each layer evolves, and future ecosystem links.
import lookup from "../../../docs/notes/federal-norm-lookup.json";
import planUrl from "../../../docs/standards-plan.md?url&no-inline";
import {
  ECOSYSTEM_GROUPS,
  STANDARD_LAYERS,
  STATUS_LABELS,
  WHAT_IS_MISSING,
  WHAT_WE_HAVE,
  type StatusKey,
} from "./standards/data.js";

function StatusBadge({ status }: { status: StatusKey }) {
  return <span class={`standards-badge standards-badge-${status}`}>{STATUS_LABELS[status]}</span>;
}

export function StandardsPage() {
  const sgb2Paragraph59 = lookup.verified.sgb2_59;
  return (
    <>
      <p class="lead">
        Wie offene Standards Mapping the Law anschlussfähig machen: Was heute schon läuft, was noch fehlt, wie sich
        jede Schnittstelle weiterentwickelt und an welche Systeme wir anknüpfen.
      </p>
      <p class="note">
        <strong>Grundregel für alle Standards:</strong> Alles fließt aus einem versionierten Release heraus oder ergänzt
        es mit geprüften Herkunftsangaben. Kein Standard schreibt ungeprüft in Relationen, Belege oder den Fachstatus
        zurück — neue Hinweise aus externen Quellen durchlaufen immer die normale Fachprüfung.
      </p>

      <section aria-labelledby="standards-have">
        <h2 id="standards-have">Was wir heute schon haben</h2>
        <p>
          Bereits umgesetzt sind erste Bausteine für Identität, Zuordnung und Herkunft. Dabei unterscheiden wir klar
          zwischen im Demo-Webauftritt veröffentlichten Beispielen und lokal gegen Release 0.1.0 getesteten Paketen.
        </p>
        <ul class="standards-list">
          {WHAT_WE_HAVE.map((item) => (
            <li key={item.id} class="standards-card">
              <div class="standards-card-head">
                <strong>{item.title}</strong>
                <StatusBadge status={item.status} />
              </div>
              <p>{item.summary}</p>
              {item.link && (
                <p class="standards-card-link">
                  <a href={item.link.href}>{item.link.label}</a>
                </p>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="standards-missing">
        <h2 id="standards-missing">Was noch fehlt und welche Grenzen gelten</h2>
        <p>
          Lokale Paket-Tests belegen das erwartete Verhalten unseres eigenen Codes. Für belastbare Interoperabilität
          und eine breitere Veröffentlichung fehlen noch vier konkrete Schritte:
        </p>
        <dl class="legend">
          {WHAT_IS_MISSING.map((gate) => (
            <div key={gate.title}>
              <dt>{gate.title}</dt>
              <dd>{gate.detail}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="standards-evolution">
        <h2 id="standards-evolution">Ausbaupfad je Standard (4 Schichten)</h2>
        <p>
          Ein Standard beweist keine inhaltliche Rechtsgültigkeit aus sich heraus, sondern übernimmt jeweils eine klar
          abgegrenzte Aufgabe. Jede Schicht baut schrittweise auf der vorherigen auf:
        </p>
        {STANDARD_LAYERS.map((layer) => (
          <div key={layer.id} class="standards-layer">
            <h3>{layer.title}</h3>
            <p class="summary">{layer.question}</p>
            <ul class="standards-list">
              {layer.items.map((item) => (
                <li key={item.id} class="standards-card">
                  <div class="standards-card-head">
                    <strong>
                      <code>{item.id}</code> {item.name}
                    </strong>
                    <StatusBadge status={item.status} />
                  </div>
                  <dl class="standards-meta">
                    <div>
                      <dt>Heute</dt>
                      <dd>{item.today}</dd>
                    </div>
                    <div>
                      <dt>Nächster Schritt</dt>
                      <dd>{item.nextStep}</dd>
                    </div>
                    <div>
                      <dt>Ausbaupfad</dt>
                      <dd>{item.evolution}</dd>
                    </div>
                  </dl>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>

      <section aria-labelledby="standards-proofs">
        <h2 id="standards-proofs">Konkrete Nachweise zum Nachprüfen</h2>
        <dl class="legend">
          <div>
            <dt>ELI &amp; LegalDocML.de — § 59 SGB II und Offline-Pilot</dt>
            <dd>
              Für <a href="./explorer/#norm=sgb2_59">§ 59 SGB II („Meldepflicht“)</a> liegen im eingesehenen amtlichen
              XML die Gesetzkennung (<code>{sgb2Paragraph59.workEli}</code>), die Fassungskennung (
              <code>{sgb2Paragraph59.expressionEli}</code>) und die Elementkennung (
              <code>{sgb2Paragraph59.elementId}</code>) vor —{" "}
              <a href={sgb2Paragraph59.paragraphHtml}>§ 59 in der eingesehenen amtlichen Fassung öffnen</a>. Welcher
              Stand an einem bestimmten Stichtag galt, bleibt separat zu prüfen; im Release 0.1.0 bleibt der ELI-Status
              daher offen.
            </dd>
            <dd>
              Der Offline-Parser (<code>@mappingthelaw/legaldocml</code> und <code>@mappingthelaw/eli</code>) ordnet in
              der gespeicherten SGB-II-Datei (156 Artikel, Fassung 2026-04-16) alle 71 SGB-II-Normen aus Release 0.1.0
              zu: 31 exakt auf Paragraphen-Ebene, 27 exakt auf Absatz-Ebene, 13 gröber (wegen Satz, Nummer oder
              Absatzbereich), 0 mehrdeutig; 115 Normen aus anderen Gesetzen bleiben offen.
            </dd>
          </div>
          <div>
            <dt>SSSOM — Nachvollziehbare Begriffszuordnungen (@mappingthelaw/term-links)</dt>
            <dd>
              Synthetisches Beispiel: „Unterlagen einreichen“ (Testvokabular A, Version 1) und „Nachweise abgeben“
              (Testvokabular B, Version 2) werden als <code>skos:closeMatch</code> geführt, weil „Unterlagen“ im
              Beispiel auch Dokumente ohne Nachweisfunktion umfasst. Der Prüfstand bleibt offen;{" "}
              <code>skos:exactMatch</code> erfordert zwingend eine menschliche Fachprüfung und wird nie automatisch
              abgeleitet.
            </dd>
          </div>
          <div>
            <dt>FIM &amp; Referenzanwendung — Sichtbare Folgen offener Prüfung</dt>
            <dd>
              Auf <a href="#fim">der FIM-Seite</a> verbinden drei geprüfte Leistungsbeispiele das Gesetz mit der
              Verwaltungsleistung. Die <a href="./reference/">statische Referenzanwendung</a> zeigt am konkreten
              Bescheidbeispiel, warum eine Anwendung bei offenem Fachstatus im Graphen keine automatische Antwort gibt.
            </dd>
          </div>
        </dl>
      </section>

      <section aria-labelledby="standards-ecosystem">
        <h2 id="standards-ecosystem">Verbindungen zu anderen Systemen und Rechtsdatenbanken</h2>
        <p>
          Geplante Anschlüsse verbinden eigene Werkzeuge, amtliche Portale und offene Wissensprojekte über standardisierte
          Dateiformate statt enger Code-Abhängigkeiten:
        </p>
        {ECOSYSTEM_GROUPS.map((group) => (
          <div key={group.id} class="standards-layer">
            <h3>{group.title}</h3>
            <dl class="legend">
              {group.entries.map((entry) => (
                <div key={entry.name}>
                  <dt>
                    {entry.url ? <a href={entry.url}>{entry.name}</a> : entry.name}{" "}
                    <span class="standards-inline-tag">{entry.standard}</span>
                  </dt>
                  <dd>{entry.role}</dd>
                  <dd>{entry.note}</dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
        <p class="note">
          <strong>Lizenz- und Kooperationsgrenze:</strong> Unser Code steht unter Apache-2.0, Texte und Release-Daten
          unter CC BY 4.0 (ausgenommen Angaben aus FIM). Mit GPL- oder AGPL-Projekten (z. B. NeuRIS, <code>fim-portal-cli</code>,
          OpenAlephSearch) tauschen wir nur über offene Standardformate Daten aus und übernehmen keinen fremden Code.
          Die Nennung eines Projekts bedeutet keine formelle Partnerschaft.
        </p>
      </section>

      <p class="cta start-actions">
        <a class="button" href={planUrl} download="standards-plan.md">
          Technischen Plan herunterladen (Markdown, Englisch)
        </a>
        <a class="button secondary" href="#fim">
          FIM-Beispiele ansehen
        </a>
        <a class="button secondary" href="./explorer/">
          Graph öffnen
        </a>
      </p>
    </>
  );
}
