import "./styles.css";

const steps = [
  {
    title: "Prüfpaket öffnen",
    text: "Ein Paket enthält 10 bis 20 Verbindungen zu einem Thema, zum Beispiel zur Mitwirkung nach §§ 60–67 SGB I.",
  },
  {
    title: "Eine Verbindung lesen",
    text: "Jede Verbindung zeigt die Aussage, ihren Beleg mit Quellenstand, den Geltungszeitraum, die Bewertung durch Sprachmodelle und den Fachstatus.",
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

export function App() {
  return (
    <div class="page">
      <header class="topbar">
        <span class="brand">Mapping the Law</span>
        <span class="badge">Demo</span>
      </header>

      <main class="content">
        <h1>Mapping the Law</h1>
        <p class="lead">Offenes Rechtswissen zum Sozialrecht, gemeinsam geprüft.</p>

        <section aria-labelledby="about">
          <h2 id="about">Worum es geht</h2>
          <p>
            Mapping the Law verbindet Normen, Bescheide, Formulare und Verfahrensschritte des
            Sozialrechts zu einem Wissensgraphen. Jede Verbindung nennt ihre Fundstelle und ihren
            Geltungszeitraum. Fachleute aus Sozialberatung und Sozialrecht können jede Verbindung
            prüfen, bestreiten oder korrigieren.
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

        <p class="next">
          In dieser Demo lässt sich noch nichts bedienen. Als Nächstes folgt das erste Prüfpaket zum
          Lesen.
        </p>
      </main>

      <footer class="footer">
        <p>Allgemeine Rechtsinformation, keine Rechtsberatung im Einzelfall.</p>
        <p>Code: Apache-2.0 · Daten und Texte: CC BY 4.0</p>
      </footer>
    </div>
  );
}
