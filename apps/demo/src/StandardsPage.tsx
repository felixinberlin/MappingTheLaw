import lookup from "../../../docs/notes/federal-norm-lookup.json" with { type: "json" };
import plan from "../../../docs/standards-plan.md?raw";
import planUrl from "../../../docs/standards-plan.md?url&no-inline";

const sections = [
  { source: "Why each standard is in the plan", title: "Warum diese Standards?" },
  { source: "Work after submission", title: "Reihenfolge und Prüfkriterien" },
  { source: "First exchange proposals", title: "Mögliche Anbindungen" },
];

function tableRows(heading: string) {
  const lines = plan.split("\n");
  const start = lines.findIndex((line) => line.replace(/^#+ /, "") === heading);
  const header = lines.findIndex((line, index) => index > start && line.startsWith("|"));
  if (start < 0 || header < 0) throw new Error(`Standards table missing: ${heading}`);
  const rows = [];
  for (const line of lines.slice(header + 2)) {
    if (!line.startsWith("|")) break;
    rows.push(line.split("|").slice(1, -1).map((cell) => cell.trim().replaceAll("**", "")));
  }
  return rows;
}

export function StandardsPage() {
  return (
    <>
      <p class="lead">Der Plan erklärt, welche Standards dem Graphen helfen, was bereits funktioniert und welche Anbindungen wir als Nächstes prüfen können. Die ausführlichen Einträge sind auf Englisch.</p>
      <section aria-labelledby="standards-eli">
        <h2 id="standards-eli">ELI — Gesetze und Fassungen identifizieren</h2>
        <p>Der European Legislation Identifier hilft dem Graphen, amtliche Quellen eindeutig zuzuordnen. Die Kennung des Gesetzes benennt das Regelwerk, die Fassungskennung einen bestimmten Stand. Für die genaue Fundstelle braucht der Graph zusätzlich einen Verweis auf die konkrete Vorschrift.</p>
        <dl class="legend">
          <div>
            <dt>Bisheriger Quellenverweis</dt>
            <dd>Der Knoten zu § 59 SGB II („Meldepflicht“) verweist auf die allgemeine Seite zur Vorschrift. Über den Verweis ist keine bestimmte Fassung festgehalten.</dd>
          </div>
          <div>
            <dt>Was der geprüfte ELI-Verweis ergänzt</dt>
            <dd>Für diesen einen Knoten können wir jetzt einen genaueren Quellenverweis zeigen. Die amtliche XML-Datei enthält die Kennung des Gesetzes, die Kennung der eingesehenen Fassung und die Elementkennung <code>art-z59</code> für § 59.</dd>
            <dd><a href="./explorer/#norm=sgb2_59">§ 59 im Graphen ansehen</a></dd>
            <dd><a href={lookup.verified.sgb2_59.paragraphHtml}>§ 59 in der eingesehenen amtlichen Fassung</a></dd>
            <dd>Die Datei belegt die Fundstelle in dieser Fassung. Welche Fassung am 22. Oktober 2026 galt, ist noch offen. Der ELI-Status im Graph-Release 0.1.0 bleibt deshalb offen.</dd>
          </div>
          <div>
            <dt>Nächster Prüfschritt</dt>
            <dd>Eine lokal gespeicherte amtliche Datei zum SGB II mit dem Release abgleichen. Exakte, mehrdeutige und offene Treffer getrennt zählen. Ein Treffer auf Absatz- oder Satzebene braucht einen Beleg für genau diese Stelle.</dd>
          </div>
        </dl>
      </section>
      <section aria-labelledby="standards-sssom">
        <h2 id="standards-sssom">SSSOM — Begriffe nachvollziehbar zuordnen</h2>
        <p>SSSOM hält beim Austausch mit anderen Vokabularen fest, wie eng zwei Begriffe zusammenhängen, worauf die Zuordnung beruht und für welche Fassungen sie gilt. So bleibt auch der Prüfstand einer vorgeschlagenen Zuordnung sichtbar.</p>
        <dl class="legend">
          <div>
            <dt>Synthetisches Beispiel</dt>
            <dd>„Unterlagen einreichen“ (Testvokabular A, Version 1) und „Nachweise abgeben“ (Testvokabular B, Version 2).</dd>
            <dd>Vorgeschlagene Zuordnung <code>skos:closeMatch</code>. Beide Begriffe beschreiben die Abgabe von Dokumenten. „Unterlagen“ umfasst im Beispiel auch Dokumente ohne Nachweisfunktion.</dd>
            <dd>Prüfstand offen. Eine Zuordnung als <code>skos:exactMatch</code> erfordert eine menschliche Prüfung.</dd>
          </div>
          <div>
            <dt>Aktueller Stand und nächster Prüfschritt</dt>
            <dd>Das Paket <code>@mappingthelaw/term-links</code> schreibt und liest diesen Beispieldatensatz bereits als SSSOM-1.0-TSV und prüft dabei Zuordnungstyp, Begründung, Fassungen und Prüfstand. Als nächster Schritt stehen eine unabhängige Prüfung mit einem externen SSSOM-Werkzeug (<code>sssom-py</code>) sowie echte geprüfte Zuordnungen aus.</dd>
          </div>
        </dl>
      </section>
      <p><a href={planUrl} download="standards-plan.md">Vollständigen Plan herunterladen (Markdown)</a></p>
      {sections.map(({ source, title }) => (
        <section key={source}>
          <h2>{title}</h2>
          <dl class="legend" lang="en">
            {tableRows(source).map(([name, purpose, decision]) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd>{purpose}</dd>
                <dd>{decision}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </>
  );
}
