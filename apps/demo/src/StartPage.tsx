const steps = [
  {
    title: "Prüfpaket öffnen",
    text: "Ein Paket enthält Verbindungen zu einem Thema, zum Beispiel zur Mitwirkung nach §§ 60–67 SGB I.",
  },
  {
    title: "Eine Verbindung lesen",
    text: "Jede Verbindung zeigt die Aussage, die zugehörigen Normen mit Quellenstand, den Geltungszeitraum, die Bewertung durch Sprachmodelle und den Fachstatus.",
  },
  {
    title: "Einschätzen",
    text: "Stimmt so, stimmt nur eingeschränkt, stimmt nicht oder andere Beziehung. Wer widerspricht, nennt Fundstelle und Quellenstand. Nicht Ihr Fachgebiet? Dann überspringen Sie die Verbindung.",
  },
  {
    title: "Veröffentlichen",
    text: "Aus den Stimmen mehrerer Fachleute entsteht der Fachstatus. Er erscheint im nächsten Release, den jede Anwendung nutzen kann.",
  },
] as const;

const statuses = [
  { mark: "●", label: "offen", text: "noch nicht von Fachleuten geprüft" },
  { mark: "◐", label: "strittig", text: "Fachleute sind sich nicht einig; alle Positionen bleiben sichtbar" },
  { mark: "✓", label: "fachlich bestätigt", text: "mehrere geprüfte Fachleute aus verschiedenen Rollen stimmen zu" },
] as const;

export function StartPage({ explorerUrl = "./explorer/" }: { explorerUrl?: string }) {
  return (
    <>
      <h1 tabIndex={-1}>Mapping the Law</h1>
      <p class="lead">Offenes Rechtswissen zum Sozialrecht, gemeinsam geprüft.</p>
      <p class="cta start-actions">
        <a class="button" href={explorerUrl}>
          Graph ansehen
        </a>
        <a class="button secondary" href="#paket&formular">
          Formular ausprobieren
        </a>
        <a class="button secondary" href="#standards/durchlauf">
          Standards-Durchlauf ansehen
        </a>
      </p>

      <section aria-labelledby="about">
        <h2 id="about">Worum es geht</h2>
        <p>
          Mapping the Law verbindet Normen, Bescheide, Formulare und Verfahrensschritte des Sozialrechts
          zu einem Wissensgraphen. Jede Verbindung soll ihre Fundstelle und ihren Geltungszeitraum
          nennen. Fachleute aus Sozialberatung und Sozialrecht können jede Verbindung prüfen, bestreiten
          oder korrigieren.
        </p>
        <p>
          Die erste Idee zu Mapping the Law entstand beim Brainstorming mit dem{" "}
          <a href="https://felixinberlin.github.io/Amelie/">Amelie Project</a>.
        </p>
        <p class="note">
          Den Graphen haben bisher Sprachmodelle erarbeitet; das Projekt hat ihn gesichtet. Fachleute
          haben ihn noch nicht geprüft. Deshalb ist der Fachstatus jeder Verbindung zunächst offen.
        </p>
      </section>

      <section aria-labelledby="howto">
        <h2 id="howto">So funktioniert die Prüfung</h2>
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
        <h2 id="start-fim">Vom Gesetz zur Verwaltung</h2>
        <p>
          Über gemeinsame Paragraphen lässt sich der Graph mit Leistungen der Verwaltung verbinden, die im
          Katalog FIM beschrieben sind. <a href="#fim">Beispiele und Erklärung ansehen</a>
        </p>
      </section>

      <section aria-labelledby="legend">
        <h2 id="legend">Was die Zeichen bedeuten</h2>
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

      <p class="cta">
        <a class="button" href="#paket">
          Prüfpaket „Mitwirkung“ ansehen
        </a>
      </p>
      <p class="next">Das erste Prüfpaket können Sie schon lesen. Das Formular für Einschätzungen lässt sich ausprobieren; echte Stimmen nimmt das Projekt noch nicht an.</p>
    </>
  );
}
