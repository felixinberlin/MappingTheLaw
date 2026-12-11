// SPDX-License-Identifier: Apache-2.0
// Explains why FIM is connected to the graph, how, and why only examples are shown.
import type { ComponentChildren } from "preact";
import { dataLang, pick } from "@mappingthelaw/explorer/language";
import { FIM_GOLD } from "@mappingthelaw/fim";
import { graphFimHash, listLinks } from "@mappingthelaw/graph-links";
import { graphSelectionHash } from "@mappingthelaw/graph-model";
import { useMemo, useState } from "preact/hooks";
import { sample } from "../sample/index.js";
import { FIM_EXAMPLES, fimRetrievedAt, fimService, type FimExample } from "./examples.js";

const steps = [
  {
    title: pick("Rechtsgrundlage lesen", "Read the legal basis"),
    text: pick("FIM nennt bei vielen Leistungen eine Rechtsgrundlage, zum Beispiel „§ 16b SGB II“. Das Programm liest Gesetz und Paragraph aus einer gespeicherten Datei.",
      "For many services FIM names a legal basis, for example “§ 16b SGB II”. The program reads law and section from a stored file."),
  },
  {
    title: pick("Mit dem Graphen vergleichen", "Compare with the graph"),
    text: pick("Verbunden wird nur, wenn Gesetz und Paragraph gleich sind. Absätze werden nicht verglichen, und ähnliche Namen reichen nie. Angaben mit mehreren möglichen Lesarten lassen wir aus.",
      "A link is made only when law and section are the same. Subsections are not compared, and similar names are never enough. We leave out information that can be read in more than one way."),
  },
  {
    title: pick("Herkunft und Stand behalten", "Keep origin and date"),
    text: pick("Abrufdatum und Freigabestatus bleiben erhalten. Der Katalog enthält auch Entwürfe; fehlt der Status, gilt er als unbekannt.",
      "Retrieval date and release status are kept. The catalogue also contains drafts; if the status is missing, it counts as unknown."),
  },
  {
    title: pick("Getrennt anzeigen", "Show separately"),
    text: pick("Ein FIM-Link ist eine Angabe zur Norm, keine Verbindung im Graphen. Er ändert weder Aussagen noch Belege oder den Fachstatus.",
      "A FIM link is information about the provision, not a relation in the graph. It changes neither statements nor evidence nor the expert status."),
  },
];

const COMMANDS = pick(`npm run fim -- norms "§ 60"   # Normen suchen
npm run fim -- show sgb1_60   # Beispiel ansehen
npm run fim -- codelist       # amtliche Liste laden
npm run fim -- check          # Schlüssel und Namen prüfen`, `npm run fim -- norms "§ 60"   # search provisions
npm run fim -- show sgb1_60   # see an example
npm run fim -- codelist       # load the official list
npm run fim -- check          # check keys and names`);

const FORMAT = new Intl.DateTimeFormat(pick("de-DE", "en-GB"), { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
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
          <span class="fim-kind">{example.conceptCount === 1 ? pick("Begriff im Graphen", "Term in the graph") : pick("Begriffe im Graphen", "Terms in the graph")}</span>
          <ul>
            {example.concepts.map((concept) => (
              <li key={concept.id}><a href={inGraph("concept", concept.id)} lang={dataLang}>{concept.label}</a></li>
            ))}
          </ul>
          {more > 0 && <span class="muted">{pick(`und ${more} weitere`, `and ${more} more`)}</span>}
        </div>
        <div class="fim-edge">
          <span>{pick("ist geregelt in", "is governed by")}</span>
          <small>{pick("Fachstatus: offen", "expert status: open")}</small>
        </div>
        <div class="fim-node fim-norm">
          <span class="fim-kind">{pick("Norm", "Provision")}</span>
          <a href={inGraph("norm", example.normKey)} lang={dataLang}>{example.citation}</a>
        </div>
        <div class="fim-edge fim-says">
          <span>{pick("Rechtsgrundlage laut FIM", "Legal basis according to FIM")}</span>
          <small lang={dataLang}>{example.fimCitation}</small>
        </div>
        <div class="fim-node">
          <span class="fim-kind">{pick("Leistung in FIM", "Service in FIM")}</span>
          <a href={service.url} lang={dataLang}>{service.name}</a>
          <span class="muted">{pick("Schlüssel", "Key")} {service.key}</span>
          {service.releaseStatus === FIM_GOLD && <span class="muted">{pick("Status in FIM: gold (fachlich freigegeben)", "status in FIM: gold (approved by the subject authority)")}</span>}
        </div>
      </div>
      <p>{example.benefit}</p>
      {inList && <p><a href={inList}>{pick("§ 60 SGB I im kleinen Beispiel ansehen", "See § 60 SGB I in the small example")}</a></p>}
    </div>
  );
}

export function FimPage({ explorerUrl = "./explorer/" }: { explorerUrl?: string }) {
  const [selected, setSelected] = useState<FimExample>(FIM_EXAMPLES[0]!);
  return (
    <>
      <h1 tabIndex={-1}>{pick("Vom Gesetz zur Verwaltungsleistung", "From the law to the administrative service")}</h1>
      <p class="lead">{pick("Warum wir den Graphen mit FIM verbinden, wie das funktioniert und wo die Grenzen liegen.", "Why we link the graph with FIM, how it works and where the limits are.")}</p>

      <section aria-labelledby="fim-why">
        <h2 id="fim-why">{pick("Warum FIM?", "Why FIM?")}</h2>
        <p>
          <strong>FIM</strong> {pick<ComponentChildren>("steht für Föderales Informationsmanagement. Damit beschreiben Bund, Länder und Kommunen ihre Leistungen, Formulare und Abläufe einheitlich. Unser Graph beschreibt, wie Begriffe und Normen des Sozialrechts zusammenhängen.",
            <>stands for <span lang="de">Föderales Informationsmanagement</span> (federal information management). With it, the federal government, the states and the municipalities describe their services, forms and processes in one way. Our graph describes how the terms and provisions of social law fit together.</>)}{" "}
          <strong>{pick("Beide nennen Paragraphen. Darüber lassen sie sich verbinden.", "Both name sections. That is how they can be linked.")}</strong>
        </p>
        <dl class="legend fim-compare">
          <div>
            <dt>{pick("Nur der Graph", "The graph alone")}</dt>
            <dd>{pick("zeigt, welche Begriffe eine Norm regelt, aber nicht, welche Leistungen der Verwaltung sich auf sie stützen.", "shows which terms a provision governs, but not which administrative services rest on it.")}</dd>
          </div>
          <div>
            <dt>{pick("Nur FIM", "FIM alone")}</dt>
            <dd>{pick("nennt Leistungen und ihre Rechtsgrundlagen, zeigt aber nicht, wie Begriffe, Pflichten und Ausnahmen zusammenhängen.", "names services and their legal bases, but does not show how terms, duties and exceptions fit together.")}</dd>
          </div>
          <div class="fim-together">
            <dt>{pick("Beide zusammen", "Both together")}</dt>
            <dd>{pick("führen vom Begriff über die Norm zur Leistung der Verwaltung und wieder zurück.", "lead from the term via the provision to the administrative service and back again.")}</dd>
          </div>
        </dl>
      </section>

      <section aria-labelledby="fim-examples">
        <h2 id="fim-examples">{pick("Drei Beispiele", "Three examples")}</h2>
        <div class="fim-choices" role="group" aria-label={pick("Beispiel auswählen", "Choose an example")}>
          {FIM_EXAMPLES.map((example) => (
            <button key={example.id} type="button" class="control" aria-pressed={example === selected} onClick={() => setSelected(example)}>
              {example.title}
            </button>
          ))}
        </div>
        <MiniGraph example={selected} explorerUrl={explorerUrl} />
        <ul class="diagram-legend">
          <li><span class="line" aria-hidden="true" /> {pick("Verbindung im Graphen, noch nicht von Fachleuten geprüft", "Relation in the graph, not yet reviewed by experts")}</li>
          <li><span class="line dashed" aria-hidden="true" /> {pick("Angabe von FIM, abgerufen am", "Information from FIM, retrieved")} {day(fimRetrievedAt)}</li>
        </ul>
        <p class="note">{pick("Ein gemeinsamer Paragraph heißt nicht, dass jemand Anspruch auf die Leistung hat. Er zeigt, wo man weiterlesen kann.", "A shared section does not mean that anyone is entitled to the service. It shows where to read on.")}</p>
      </section>

      <section aria-labelledby="fim-use">
        <h2 id="fim-use">{pick("Was bringt das?", "What is it good for?")}</h2>
        <ul>
          <li><strong>{pick("Bei Gesetzesänderungen:", "When laws change:")}</strong> {pick("Ändert sich ein Paragraph, lässt sich nachsehen, welche Begriffe im Graphen und welche verknüpften Leistungen zu prüfen sind. Automatische Hinweise dazu gibt es noch nicht.", "When a section changes, you can look up which terms in the graph and which linked services need checking. There are no automatic notices yet.")}</li>
          <li><strong>{pick("In der Beratung:", "In advice work:")}</strong> {pick("Vom Begriff geht es über die Norm direkt zur Seite der Leistung im FIM-Portal.", "From the term, via the provision, straight to the service's page in the FIM portal.")}</li>
          <li><strong>{pick("Für andere Programme:", "For other programs:")}</strong> {pick("Der amtliche Leistungsschlüssel bezeichnet überall dieselbe Leistung. So lassen sich Daten verbinden, ohne Namen zu vergleichen.", "The official service key names the same service everywhere. So data can be linked without comparing names.")}</li>
          <li><strong>{pick("Später für Formulare:", "Later, for forms:")}</strong> {pick("Fachleute könnten prüfen, welches Formularfeld zu welchem Begriff passt.", "Experts could check which form field fits which term.")}</li>
        </ul>
      </section>

      <section aria-labelledby="fim-how">
        <h2 id="fim-how">{pick("So funktioniert es", "How it works")}</h2>
        <ol class="steps">
          {steps.map((step) => (
            <li key={step.title}>
              <strong>{step.title}</strong>
              <span>{step.text}</span>
            </li>
          ))}
        </ol>
        <p>{pick("Diese Website lädt nichts aus FIM; nur ein Klick auf einen Link öffnet das FIM-Portal. Verknüpft wird auf dem eigenen Rechner. Das Programm lädt Daten nur, wenn jemand es startet.", "This website loads nothing from FIM; only a click on a link opens the FIM portal. Linking happens on your own computer. The program loads data only when someone starts it.")}</p>
      </section>

      <section aria-labelledby="fim-not">
        <h2 id="fim-not">{pick("Was wir bewusst nicht übernehmen", "What we deliberately do not take over")}</h2>
        <ul>
          <li>
            <strong>{pick("Zuordnungen nach Namen:", "Matching by name:")}</strong> {pick("In einem früheren Prototyp stand die Feldnummer", "In an earlier prototype the field number")} <code>F00000102</code>{" "}
            {pick("für „Hauptantrag“. In FIM heißt dieses Feld „Handelsregisternummer“. Die Nummer gibt es also, sie bedeutet aber etwas anderes. Deshalb vergleicht unser Programm bei der Prüfung auch den amtlichen Namen.",
              "stood for “Hauptantrag” (main application). In FIM this field is called “Handelsregisternummer” (commercial register number). So the number exists, but it means something else. That is why our program also compares the official name when checking.")}
          </li>
          <li>
            <strong>{pick("Ungeprüfte Formularfelder:", "Unchecked form fields:")}</strong> {pick("Bei Formularfeldern reicht der Vergleich der Paragraphen nicht: Derselbe Paragraph kann für viele Felder gelten. Unser Programm kann deshalb nur Vorschläge machen, über die Menschen entscheiden. Bisher gibt es keine.",
              "For form fields, comparing sections is not enough: the same section can apply to many fields. So our program can only make suggestions for people to decide on. There are none yet.")}
          </li>
          <li><strong>{pick("Anträge:", "Applications:")}</strong> {pick("Mapping the Law füllt keine Anträge aus und verschickt keine.", "Mapping the Law neither fills in nor sends applications.")}</li>
        </ul>
      </section>

      <section aria-labelledby="fim-data">
        <h2 id="fim-data">{pick("Warum nur Beispiele und nicht alle Daten?", "Why only examples and not all the data?")}</h2>
        <p>
          {pick("Wir haben", "We have")} <strong>{pick("keine Lizenz gefunden", "found no licence")}</strong>{" "}
          {pick("die die Weitergabe der Daten aus dem FIM-Portal regelt. Dass sie öffentlich abrufbar sind, reicht uns nicht. Das heißt nicht, dass die Weitergabe verboten ist: Die Rechte sind noch nicht geklärt, und wir möchten bei der FITKO nachfragen. Bis dahin zeigen wir nur drei Beispiele mit Schlüssel, Name, Status, Link und Angabe der Rechtsgrundlage, aber keine Beschreibungen aus FIM. Unsere Lizenz CC BY 4.0 gilt für diese Angaben nicht.",
            "that governs passing on the data from the FIM portal. That they are publicly available is not enough for us. It does not mean passing them on is forbidden: the rights are not settled yet, and we want to ask FITKO. Until then we show only three examples with key, name, status, link and legal basis, but no descriptions from FIM. Our licence CC BY 4.0 does not apply to this information.")}
        </p>
        <p>
          {pick("Außerdem schließt das Portal in seiner", "In addition, the portal's")} <code>robots.txt</code>{" "}
          {pick("bestimmte KI-Agenten vom automatischen Abruf aus. Die Beispiele stammen aus einem automatischen Abruf mit einem KI-Agenten, bevor wir das bemerkt haben. Seitdem rufen unsere KI-Agenten dort nichts mehr ab. Neue Daten kommen aus Dateien, die Menschen bereitstellen, oder nach einer Erlaubnis.",
            "excludes certain AI agents from automatic retrieval. The examples come from an automatic retrieval with an AI agent before we noticed this. Since then our AI agents retrieve nothing there. New data comes from files people provide, or after permission.")}
        </p>
        <p>
          <strong>{pick("Dass es auch mit mehr Daten geht, zeigt unser lokaler Test:", "Our local test shows that it also works with more data:")}</strong>{" "}
          {pick("In einem Auszug mit 1.062 Leistungen haben wir 83 gefunden, die zu 73 der 186 Normen in Release 0.1.0 passen. Davon haben 52 den Status „gold“. Ohne Link ist nicht gesagt, dass es keine Leistung gibt: Der Auszug ist nicht der ganze Katalog, und unklare Angaben fehlen.",
            "In an extract of 1,062 services we found 83 that match 73 of the 186 provisions in release 0.1.0. Of these, 52 have the status “gold”. No link does not mean there is no service: the extract is not the whole catalogue, and unclear information is left out.")}
        </p>
      </section>

      <section aria-labelledby="fim-local">
        <h2 id="fim-local">{pick("Selbst ausprobieren", "Try it yourself")}</h2>
        <p>
          {pick("Die 186 Normen des Graphen sind bei der Installation schon dabei: mit Fundstelle und, wo vorhanden, einem Link zum amtlichen Text. Die Gesetzestexte selbst sind nicht enthalten. Nach der Installation geht es im Terminal weiter:",
            "The graph's 186 provisions come with the installation: with citation and, where available, a link to the official text. The statutes themselves are not included. After installing, continue in the terminal:")}
        </p>
        <pre class="fim-commands" tabIndex={0} aria-label={pick("Befehle", "Commands")}><code>{COMMANDS}</code></pre>
        <p>
          <code>codelist</code> {pick("lädt die amtliche Liste der Schlüssel und Namen aus dem XRepository.", "loads the official list of keys and names from the XRepository.")} <code>check</code>{" "}
          {pick("vergleicht die Links damit. Ein anderer Name kann auch bedeuten, dass eine Leistung umbenannt wurde.", "compares the links with it. A different name can also mean that a service was renamed.")}
        </p>
        <p>
          {pick("Für weitere Links braucht es auch die Rechtsgrundlagen aus dem FIM-Portal: zuerst", "More links also need the legal bases from the FIM portal: first")} <code>npm run fim -- services</code>,{" "}
          {pick("dann", "then")} <code>npm run fim -- link</code>. <code>services</code>{" "}
          {pick("dürfen nur Menschen in einem eigenen Terminal starten, nicht KI-Agenten. Alle Daten bleiben auf dem eigenen Rechner. Vor der Nutzung muss jede Person selbst klären, ob sie erlaubt ist; veröffentlicht werden sollen die Daten nicht.",
            "may only be started by people in their own terminal, not by AI agents. All data stays on your own computer. Before using it, everyone has to check for themselves whether it is allowed; the data is not to be published.")}
        </p>
      </section>

      <p class="cta start-actions">
        <a class="button" href={`${explorerUrl}${graphFimHash(selected.normKey)}`}>{pick(`${selected.citation} im Graphen ansehen`, `See ${selected.citation} in the graph`)}</a>
        <a class="button secondary" href="https://fimportal.de/">{pick("FIM-Portal öffnen", "Open the FIM portal (German)")}</a>
      </p>
    </>
  );
}
