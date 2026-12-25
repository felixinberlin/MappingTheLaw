import { pick } from "@mappingthelaw/explorer/language";
import { releasePath } from "./standards/releaseLinks.js";
import anatomySvgUrl from "../../../docs/images/statement-anatomy.svg?url&no-inline";
import explorerSvgUrl from "../../../docs/images/explorer-widerspruch.svg?url&no-inline";
import horizonSvgUrl from "../../../docs/images/horizon-roadmap.svg?url&no-inline";

const steps = [
  {
    title: pick("Prüfpaket öffnen", "Open a review package"),
    text: pick("Ein Paket enthält Verbindungen zu einem Thema, zum Beispiel zur Mitwirkung nach §§ 60–67 SGB I.",
      "A package contains the relations on one topic, for example on the duty to cooperate under §§ 60–67 SGB I."),
  },
  {
    title: pick("Eine Verbindung lesen", "Read a relation"),
    text: pick("Jede Verbindung zeigt die Aussage, die zugehörigen Normen mit Quellenstand, den Geltungszeitraum, die Bewertung durch Sprachmodelle und den Fachstatus.",
      "Each relation shows the statement, its provisions with source date, the period of validity, the assessment by language models and the expert status."),
  },
  {
    title: pick("Einschätzen", "Assess"),
    text: pick("Stimmt so, stimmt nur eingeschränkt, stimmt nicht oder andere Beziehung. Wer widerspricht, nennt Fundstelle und Quellenstand. Nicht Ihr Fachgebiet? Dann überspringen Sie die Verbindung.",
      "Correct as stated, correct only with limits, not correct, or a different relation. Whoever objects gives a citation and its source date. Not your field? Then skip the relation."),
  },
  {
    title: pick("Veröffentlichen", "Publish"),
    text: pick("Aus den Stimmen mehrerer Fachleute entsteht der Fachstatus. Er erscheint im nächsten Release, den jede Anwendung nutzen kann.",
      "The votes of several experts make up the expert status. It appears in the next release, which any application can use."),
  },
];

const statuses = [
  { mark: "●", label: pick("offen", "open"), text: pick("noch nicht von Fachleuten geprüft", "not yet reviewed by experts") },
  { mark: "◐", label: pick("strittig", "disputed"), text: pick("Fachleute sind sich nicht einig; alle Positionen bleiben sichtbar", "experts disagree; every position stays visible") },
  { mark: "✓", label: pick("fachlich bestätigt", "confirmed by experts"), text: pick("mehrere geprüfte Fachleute aus verschiedenen Rollen stimmen zu", "several verified experts in different roles agree") },
];

export function StartPage({ explorerUrl = "./explorer/" }: { explorerUrl?: string }) {
  return (
    <>
      <h1 tabIndex={-1}>Mapping the Law</h1>
      <p class="lead">{pick("Offenes Rechtswissen zum Sozialrecht, gemeinsam geprüft.", "Open legal knowledge on German social law, reviewed together.")}</p>
      <p class="cta start-actions">
        <a class="button" href={explorerUrl}>
          {pick("Graph ansehen", "See the graph")}
        </a>
        <a class="button secondary" href="#paket&formular">
          {pick("Formular ausprobieren", "Try the form")}
        </a>
        <a class="button secondary" href="#standards/durchlauf">
          {pick("Standards-Durchlauf ansehen", "See the standards walkthrough")}
        </a>
      </p>

      <section aria-labelledby="about">
        <h2 id="about">{pick("Worum es geht", "What it is about")}</h2>
        <p>
          {pick("Mapping the Law verbindet Normen, Bescheide, Formulare und Verfahrensschritte des Sozialrechts zu einem Wissensgraphen. Jede Verbindung soll ihre Fundstelle und ihren Geltungszeitraum nennen. Fachleute aus Sozialberatung und Sozialrecht können jede Verbindung prüfen, bestreiten oder korrigieren.",
            "Mapping the Law links the provisions, decisions, forms and procedural steps of German social law into a knowledge graph. Each relation is meant to name its citation and its period of validity. Experts from social advice and social law can review, dispute or correct every relation.")}
        </p>
        <p>
          {pick("Die erste Idee zu Mapping the Law entstand beim Brainstorming mit dem", "The first idea for Mapping the Law came from brainstorming with the")}{" "}
          <a href="https://felixinberlin.github.io/Amelie/">Amelie Project</a>.
        </p>
        <p class="note">
          {pick("Den Graphen haben bisher Sprachmodelle erarbeitet; das Projekt hat ihn gesichtet. Fachleute haben ihn noch nicht geprüft. Deshalb ist der Fachstatus jeder Verbindung zunächst offen.",
            "So far language models have built the graph, and the project has screened it. Experts have not reviewed it yet, so the expert status of every relation is open for now.")}
        </p>
        <figure class="start-figure">
          <img
            src={anatomySvgUrl}
            alt={pick("Aufbau einer prüfbaren Rechtsaussage: Aussage im Graphen, drei getrennte Prüfebenen und Wirkung in nachnutzenden Anwendungen",
              "Structure of a reviewable legal statement: the statement in the graph, three separate levels of review and its effect in applications that reuse it (figure in German)")}
            loading="lazy"
            width={1380}
            height={564}
          />
        </figure>
      </section>

      <section aria-labelledby="graph-preview">
        <h2 id="graph-preview">{pick("Blick in den veröffentlichten Graphen", "A look into the published graph")}</h2>
        <p>
          {pick("Release 0.8.0 umfasst 269 Begriffe, 335 Normen und 838 Verbindungen. Für 180 Normen nennt es Fassung und Stelle im amtlichen RIS-Text. Im Explorer lassen sich die Normen und ihre Verbindungen als Karte oder Liste lesen.",
            "Release 0.8.0 has 269 terms, 335 provisions and 838 relations. For 180 provisions it names the version and place in the official RIS text. In the explorer the provisions and their relations can be read as a map or a list.")}
          {" "}<a href={`./${releasePath}/`}>{pick("Daten und Downloads zu Release 0.8.0", "Data and downloads for release 0.8.0")}</a>.
        </p>
        <p>
          {pick("Was bedeutet „setzt voraus“, „kann auslösen“ oder „ist Ausnahme zu“, und warum gibt es diese Verbindungen?", "What do “requires”, “can trigger” or “is an exception to” mean, and why do these relations exist?")}{" "}
          <a href="#beziehungsarten">{pick("Die Beziehungsarten mit Zahlen und Beispielen", "The relation types with numbers and examples")}</a>
        </p>
        <figure class="start-figure">
          <img
            src={explorerSvgUrl}
            alt={pick("Echte Nachbarschaft aus Release 0.1.0 rund um Widerspruch gegen einen Verwaltungsakt mit 17 direkten Verbindungen",
              "Real neighbourhood from release 0.1.0 around an objection against an administrative act, with 17 direct relations (figure in German)")}
            loading="lazy"
            width={1680}
            height={856}
          />
          <figcaption>{pick("Beispiel-Nachbarschaft aus Release 0.1.0.", "Example neighbourhood from release 0.1.0.")}</figcaption>
        </figure>
      </section>

      <section aria-labelledby="howto">
        <h2 id="howto">{pick("So funktioniert die Prüfung", "How the review works")}</h2>
        <ol class="steps">
          {steps.map((step) => (
            <li key={step.title}>
              <strong>{step.title}</strong>
              <span>{step.text}</span>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="start-fim">
        <h2 id="start-fim">{pick("Vom Gesetz zur Verwaltung", "From the law to the administration")}</h2>
        <p>
          {pick("Über gemeinsame Paragraphen lässt sich der Graph mit Leistungen der Verwaltung verbinden, die im Katalog FIM beschrieben sind.",
            "Through shared sections the graph can be linked to administrative services described in the FIM catalogue.")}{" "}
          <a href="#fim">{pick("Beispiele und Erklärung ansehen", "See examples and explanation")}</a>
        </p>
      </section>

      <section aria-labelledby="legend">
        <h2 id="legend">{pick("Was die Zeichen bedeuten", "What the marks mean")}</h2>
        <dl class="legend">
          {statuses.map((status) => (
            <div key={status.label}>
              <dt>
                <span aria-hidden="true" class="mark">
                  {status.mark}
                </span>{" "}
                {status.label}
              </dt>
              <dd>{status.text}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="horizon">
        <h2 id="horizon">{pick("Was gemeinsam daraus wachsen kann", "What can grow from it together")}</h2>
        <p>
          {pick("Das technische Fundament, die Prüfregeln und die offenen Austauschformate stehen bereit. Wenn Beratungsstellen, Erwerbsloseninitiativen, Fachanwaltschaft, Law Clinics und Wissenschaft kleine Themenpakete gegenlesen, wächst daraus Schritt für Schritt ein gemeinsamer Wissensstamm für soziale Anwendungen — mit sichtbaren Streitständen, Hinweisen bei Gesetzesreformen und bewusster Enthaltung, wo menschliche Beratung gefragt ist.",
            "The technical foundation, the review rules and the open exchange formats are ready. When advice centres, initiatives of unemployed people, specialist lawyers, law clinics and researchers review small topic packages, a shared body of knowledge for social applications grows step by step — with visible disputes, notices when laws are reformed and deliberate abstention where human advice is needed.")}
        </p>
        <figure class="start-figure">
          <img
            src={horizonSvgUrl}
            alt={pick("Drei Ausbaustufen: vom heutigen technischen Fundament über ein Fachnetzwerk zur gemeinsamen öffentlichen Infrastruktur",
              "Three stages: from today's technical foundation via an expert network to shared public infrastructure (figure in German)")}
            loading="lazy"
            width={1280}
            height={492}
          />
        </figure>
      </section>

      <p class="cta">
        <a class="button" href="#paket">
          {pick("Prüfpaket „Mitwirkung“ ansehen", "See the review package “Mitwirkung” (duty to cooperate)")}
        </a>
      </p>
      <p class="next">{pick("Das erste Prüfpaket können Sie schon lesen. Das Formular für Einschätzungen lässt sich ausprobieren; echte Stimmen nimmt das Projekt noch nicht an.",
        "You can already read the first review package. The assessment form can be tried out; the project does not accept real votes yet.")}</p>
    </>
  );
}
