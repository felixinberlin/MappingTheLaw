// SPDX-License-Identifier: Apache-2.0
// Explains why FIM is connected to the graph, how, and why only examples are shown.
import { FIM_GOLD } from "@mappingthelaw/fim";
import { graphFimHash, listLinks } from "@mappingthelaw/graph-links";
import { graphSelectionHash } from "@mappingthelaw/graph-model";
import { useMemo, useState } from "preact/hooks";
import { sample } from "../sample/index.js";
import { FIM_EXAMPLES, fimRetrievedAt, fimService, type FimExample } from "./examples.js";

const steps = [
  {
    title: "Rechtsgrundlage lesen",
    text: "FIM nennt bei vielen Leistungen eine Rechtsgrundlage, zum Beispiel „§ 16b SGB II“. Das Programm liest Gesetz und Paragraph aus einer gespeicherten Datei.",
  },
  {
    title: "Mit dem Graphen vergleichen",
    text: "Verbunden wird nur, wenn Gesetz und Paragraph gleich sind. Absätze werden nicht verglichen, und ähnliche Namen reichen nie. Angaben mit mehreren möglichen Lesarten lassen wir aus.",
  },
  {
    title: "Herkunft und Stand behalten",
    text: "Abrufdatum und Freigabestatus bleiben erhalten. Der Katalog enthält auch Entwürfe; fehlt der Status, gilt er als unbekannt.",
  },
  {
    title: "Getrennt anzeigen",
    text: "Ein FIM-Link ist eine Angabe zur Norm, keine Verbindung im Graphen. Er ändert weder Aussagen noch Belege oder den Fachstatus.",
  },
] as const;

const COMMANDS = `npm run fim -- norms "§ 60"   # Normen suchen
npm run fim -- show sgb1_60   # Beispiel ansehen
npm run fim -- codelist       # amtliche Liste laden
npm run fim -- check          # Schlüssel und Namen prüfen`;

const FORMAT = new Intl.DateTimeFormat("de-DE", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const day = (iso: string) => FORMAT.format(new Date(`${iso}T00:00:00Z`));

function MiniGraph({ example, explorerUrl }: { example: FimExample; explorerUrl: string }) {
  const service = fimService(example);
  const inGraph = (kind: "concept" | "norm", id: string) => `${explorerUrl}${graphSelectionHash({ kind: "node", id: `${kind}:${id}` })}`;
  const inList = useMemo(() => listLinks(sample).norm(example.normKey), [example]);
  const more = example.conceptCount - example.concepts.length;
  return (
    <div class="fim-example" aria-live="polite">
      <div class="fim-graph">
        <div class="fim-node">
          <span class="fim-kind">{example.conceptCount === 1 ? "Begriff im Graphen" : "Begriffe im Graphen"}</span>
          <ul>
            {example.concepts.map((concept) => (
              <li key={concept.id}><a href={inGraph("concept", concept.id)}>{concept.label}</a></li>
            ))}
          </ul>
          {more > 0 && <span class="muted">und {more} weitere</span>}
        </div>
        <div class="fim-edge">
          <span>ist geregelt in</span>
          <small>Fachstatus: offen</small>
        </div>
        <div class="fim-node fim-norm">
          <span class="fim-kind">Norm</span>
          <a href={inGraph("norm", example.normKey)}>{example.citation}</a>
        </div>
        <div class="fim-edge fim-says">
          <span>Rechtsgrundlage laut FIM</span>
          <small>{example.fimCitation}</small>
        </div>
        <div class="fim-node">
          <span class="fim-kind">Leistung in FIM</span>
          <a href={service.url}>{service.name}</a>
          <span class="muted">Schlüssel {service.key}</span>
          {service.releaseStatus === FIM_GOLD && <span class="muted">Status in FIM: gold (fachlich freigegeben)</span>}
        </div>
      </div>
      <p>{example.benefit}</p>
      {inList && <p><a href={inList}>§ 60 SGB I im kleinen Beispiel ansehen</a></p>}
    </div>
  );
}

export function FimPage({ explorerUrl = "./explorer/" }: { explorerUrl?: string }) {
  const [selected, setSelected] = useState<FimExample>(FIM_EXAMPLES[0]!);
  return (
    <>
      <h1 tabIndex={-1}>Vom Gesetz zur Verwaltungsleistung</h1>
      <p class="lead">Warum wir den Graphen mit FIM verbinden, wie das funktioniert und wo die Grenzen liegen.</p>

      <section aria-labelledby="fim-why">
        <h2 id="fim-why">Warum FIM?</h2>
        <p>
          <strong>FIM</strong> steht für Föderales Informationsmanagement. Damit beschreiben Bund, Länder und
          Kommunen ihre Leistungen, Formulare und Abläufe einheitlich. Unser Graph beschreibt, wie Begriffe und
          Normen des Sozialrechts zusammenhängen. <strong>Beide nennen Paragraphen. Darüber lassen sie sich verbinden.</strong>
        </p>
        <dl class="legend fim-compare">
          <div>
            <dt>Nur der Graph</dt>
            <dd>zeigt, welche Begriffe eine Norm regelt, aber nicht, welche Leistungen der Verwaltung sich auf sie stützen.</dd>
          </div>
          <div>
            <dt>Nur FIM</dt>
            <dd>nennt Leistungen und ihre Rechtsgrundlagen, zeigt aber nicht, wie Begriffe, Pflichten und Ausnahmen zusammenhängen.</dd>
          </div>
          <div class="fim-together">
            <dt>Beide zusammen</dt>
            <dd>führen vom Begriff über die Norm zur Leistung der Verwaltung und wieder zurück.</dd>
          </div>
        </dl>
      </section>

      <section aria-labelledby="fim-examples">
        <h2 id="fim-examples">Drei Beispiele</h2>
        <div class="fim-choices" role="group" aria-label="Beispiel auswählen">
          {FIM_EXAMPLES.map((example) => (
            <button key={example.id} type="button" class="control" aria-pressed={example === selected} onClick={() => setSelected(example)}>
              {example.title}
            </button>
          ))}
        </div>
        <MiniGraph example={selected} explorerUrl={explorerUrl} />
        <ul class="diagram-legend">
          <li><span class="line" aria-hidden="true" /> Verbindung im Graphen, noch nicht von Fachleuten geprüft</li>
          <li><span class="line dashed" aria-hidden="true" /> Angabe von FIM, abgerufen am {day(fimRetrievedAt)}</li>
        </ul>
        <p class="note">Ein gemeinsamer Paragraph heißt nicht, dass jemand Anspruch auf die Leistung hat. Er zeigt, wo man weiterlesen kann.</p>
      </section>

      <section aria-labelledby="fim-use">
        <h2 id="fim-use">Was bringt das?</h2>
        <ul>
          <li><strong>Bei Gesetzesänderungen:</strong> Ändert sich ein Paragraph, lässt sich nachsehen, welche Begriffe im Graphen und welche verknüpften Leistungen zu prüfen sind. Automatische Hinweise dazu gibt es noch nicht.</li>
          <li><strong>In der Beratung:</strong> Vom Begriff geht es über die Norm direkt zur Seite der Leistung im FIM-Portal.</li>
          <li><strong>Für andere Programme:</strong> Der amtliche Leistungsschlüssel bezeichnet überall dieselbe Leistung. So lassen sich Daten verbinden, ohne Namen zu vergleichen.</li>
          <li><strong>Später für Formulare:</strong> Fachleute könnten prüfen, welches Formularfeld zu welchem Begriff passt.</li>
        </ul>
      </section>

      <section aria-labelledby="fim-how">
        <h2 id="fim-how">So funktioniert es</h2>
        <ol class="steps">
          {steps.map((step) => (
            <li key={step.title}>
              <strong>{step.title}</strong>
              <span>{step.text}</span>
            </li>
          ))}
        </ol>
        <p>Diese Website lädt nichts aus FIM; nur ein Klick auf einen Link öffnet das FIM-Portal. Verknüpft wird auf dem eigenen Rechner. Das Programm lädt Daten nur, wenn jemand es startet.</p>
      </section>

      <section aria-labelledby="fim-not">
        <h2 id="fim-not">Was wir bewusst nicht übernehmen</h2>
        <ul>
          <li>
            <strong>Zuordnungen nach Namen:</strong> In einem früheren Prototyp stand die Feldnummer <code>F00000102</code> für
            „Hauptantrag“. In FIM heißt dieses Feld „Handelsregisternummer“. Die Nummer gibt es also, sie bedeutet aber
            etwas anderes. Deshalb vergleicht unser Programm bei der Prüfung auch den amtlichen Namen.
          </li>
          <li>
            <strong>Ungeprüfte Formularfelder:</strong> Bei Formularfeldern reicht der Vergleich der Paragraphen nicht:
            Derselbe Paragraph kann für viele Felder gelten. Unser Programm kann deshalb nur Vorschläge machen, über die
            Menschen entscheiden. Bisher gibt es keine.
          </li>
          <li><strong>Anträge:</strong> Mapping the Law füllt keine Anträge aus und verschickt keine.</li>
        </ul>
      </section>

      <section aria-labelledby="fim-data">
        <h2 id="fim-data">Warum nur Beispiele und nicht alle Daten?</h2>
        <p>
          Wir haben <strong>keine Lizenz gefunden</strong>, die die Weitergabe der Daten aus dem FIM-Portal regelt. Dass sie
          öffentlich abrufbar sind, reicht uns nicht. Das heißt nicht, dass die Weitergabe verboten ist: Die Rechte sind
          noch nicht geklärt, und wir möchten bei der FITKO nachfragen. Bis dahin zeigen wir nur drei Beispiele mit
          Schlüssel, Name, Status, Link und Angabe der Rechtsgrundlage, aber keine Beschreibungen aus FIM.
          Unsere Lizenz CC BY 4.0 gilt für diese Angaben nicht.
        </p>
        <p>
          Außerdem schließt das Portal in seiner <code>robots.txt</code> bestimmte KI-Agenten vom automatischen Abruf aus.
          Die Beispiele stammen aus einem automatischen Abruf mit einem KI-Agenten, bevor wir das bemerkt haben. Seitdem rufen
          unsere KI-Agenten dort nichts mehr ab. Neue Daten kommen aus Dateien, die Menschen bereitstellen, oder nach einer
          Erlaubnis.
        </p>
        <p>
          <strong>Dass es auch mit mehr Daten geht, zeigt unser lokaler Test:</strong> In einem Auszug mit 1.062 Leistungen haben wir
          83 gefunden, die zu 73 der 186 Normen in Release 0.1.0 passen. Davon haben 52 den Status „gold“. Ohne Link ist
          nicht gesagt, dass es keine Leistung gibt: Der Auszug ist nicht der ganze Katalog, und unklare Angaben fehlen.
        </p>
      </section>

      <section aria-labelledby="fim-local">
        <h2 id="fim-local">Selbst ausprobieren</h2>
        <p>
          Die 186 Normen des Graphen sind bei der Installation schon dabei: mit Fundstelle und, wo vorhanden, einem
          Link zum amtlichen Text. Die Gesetzestexte selbst sind nicht enthalten. Nach der Installation geht es im
          Terminal weiter:
        </p>
        <pre class="fim-commands" tabIndex={0} aria-label="Befehle"><code>{COMMANDS}</code></pre>
        <p>
          <code>codelist</code> lädt die amtliche Liste der Schlüssel und Namen aus dem XRepository. <code>check</code> vergleicht
          die Links damit. Ein anderer Name kann auch bedeuten, dass eine Leistung umbenannt wurde.
        </p>
        <p>
          Für weitere Links braucht es auch die Rechtsgrundlagen aus dem FIM-Portal: zuerst <code>npm run fim -- services</code>,
          dann <code>npm run fim -- link</code>. <code>services</code> dürfen nur Menschen in einem eigenen Terminal starten,
          nicht KI-Agenten. Alle Daten bleiben auf dem eigenen Rechner. Vor der Nutzung muss jede Person selbst klären, ob
          sie erlaubt ist; veröffentlicht werden sollen die Daten nicht.
        </p>
      </section>

      <p class="cta start-actions">
        <a class="button" href={`${explorerUrl}${graphFimHash(selected.normKey)}`}>{selected.citation} im Graphen ansehen</a>
        <a class="button secondary" href="https://fimportal.de/">FIM-Portal öffnen</a>
      </p>
    </>
  );
}
