# Vision

Mapping the Law soll allgemeines Rechtswissen als öffentliche Infrastruktur pflegen: Aussagen modellieren, ihre Belege offenlegen, fachliche Einwände bearbeiten und reproduzierbare Releases anbieten. Verlässlich heißt dabei nicht nur „richtig“. Es heißt auch: Bedingungen, Ausnahmen und Unsicherheit sind sichtbar, und eine Anwendung weiß, wann sie sich enthalten muss.

## Das Problem

Sozialrechtliches Wissen steckt verteilt in Gesetzen, Weisungen, Formularen und Verfahrenshinweisen. Beratungsstellen und Entwicklerteams erschließen dieselben Zusammenhänge immer wieder neu. Digitale Werkzeuge, auch KI-Assistenten, nennen Fristen und Pflichten, ohne offenzulegen, worauf sie beruhen. Ob jemand mit Fachkenntnis eine Aussage geprüft hat, ist von außen nicht zu erkennen.

## Die Idee

Ein offener Wissensgraph, in dem jede Verbindung einzeln prüfbar ist:

1. **Modellieren:** Konzepte (z. B. „Meldeaufforderung“), Normen (z. B. § 59 SGB II) und typisierte Beziehungen zwischen ihnen, jeweils mit Fundstelle, Quellenstand und Geltungszeitraum.
2. **Prüfen:** Fachleute stimmen über einzelne Verbindungen ab: zustimmen, ablehnen, eine andere Beziehung vorschlagen oder den Geltungsbereich eingrenzen. Jeder Einwand braucht einen Beleg. Abweichende Auslegungen bleiben nebeneinander sichtbar.
3. **Trennen:** Was Sprachmodelle vorschlagen und was Menschen fachlich geprüft haben, wird nie vermischt.
4. **Nachverfolgen:** Ändert sich eine Quelle, werden betroffene Prüfungen als veraltet markiert. Jede Entscheidung bleibt mit Herkunft im Prüfprotokoll nachvollziehbar.
5. **Veröffentlichen:** Versionierte Releases mit Änderungsprotokoll und maschinenlesbarem Diff, die jede Anwendung einbinden kann.

## Erste Domäne

Die Grundsicherung für Arbeitsuchende (SGB II) mit den angrenzenden Regeln aus SGB I, SGB III, SGB X und SGG. Weitere Rechtsgebiete sind spätere Möglichkeiten, keine Zusage. Schemas und Prüfabläufe sollen von der Domäne unabhängig bleiben.

## Für wen

- **Fachleute aus Sozialberatung und Sozialrecht**, die prüfen und korrigieren. Ihre Beiträge dienen einem öffentlichen Gut mit gleichem Zugang für alle, nicht einem privaten Anbieter.
- **Entwicklerteams sozialer Anwendungen**, die belegtes Wissen nachnutzen, statt es neu zu erschließen.
- **Mittelbar Ratsuchende**, deren Werkzeuge ihre Grundlagen offenlegen.

## Was Mapping the Law nicht ist

- Keine Rechtsberatung im Einzelfall und kein Ersatz für Beratungsstellen.
- Keine Fallverwaltung und kein Ort für echte Bescheide oder personenbezogene Daten.
- Kein Produkt eines einzelnen Anbieters. Anwendungen erhalten gleichberechtigten Zugang zu den Releases.

## Woran wir Erfolg messen

- Ein Änderungsvorschlag von außerhalb des Projekts durchläuft Prüfung und Release.
- Zwei voneinander unabhängige Anwendungen nutzen denselben Release.
- Der Anteil fachlich geprüfter Verbindungen wächst, und strittige Stellen sind dokumentiert statt verborgen.
- Qualität und Pflegbarkeit gehen vor Größe des Graphen.

## Was gemeinsam daraus wachsen kann

Das technische Fundament steht offen bereit: Datenmodell, Prüf- und Enthaltungsregeln, versionierte Entwurfs-Releases bis [`0.2.0`](../data/releases/0.2.0/), interaktive Ansichten und anschlussfähige Austauschformate. Der entscheidende nächste Schritt ist sozial und fachlich, nicht rein technisch.

Wenn Beratungsstellen, Erwerbsloseninitiativen, Fachanwältinnen und Fachanwälte, Law Clinics und Forschungseinrichtungen kleine Themenpakete gegenlesen, entsteht Stück für Stück ein öffentlicher Wissensstamm, den kein einzelnes Team allein pflegen müsste:

- **Geteilte Sorgfalt:** Eine einmal mit Fundstelle geklärte Voraussetzung oder Ausnahme hilft sofort allen nachnutzenden Werkzeugen.
- **Widerstandsfähigkeit bei Reformen:** Ändert sich ein Gesetz, zeigt der Fassungsabgleich gezielt die betroffenen Verbindungen, statt dass veraltete Annahmen unbemerkt in verschiedenen Projekten weiterlaufen.
- **Vertrauen durch Ehrlichkeit:** Digitale Hilfen können Ratsuchenden transparent zeigen, worauf eine Auskunft beruht — und sich dort bewusst zurückhalten, wo ein Mensch in der Beratung gefragt ist.
