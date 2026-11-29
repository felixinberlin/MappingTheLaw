# Mitwirken an Mapping the Law

Willkommen sind zwei Arten von Beiträgen: **fachliche Prüfung** (Sozialberatung, Sozialrecht) und **technische Weiterentwicklung** (Code, Schemas, Validierung, Dokumentation).

Code und der erste Daten-Release sind da, eine Fachprüfung steht noch aus. Am meisten helfen Issues mit Hinweisen, Fragen und Fundstellen. Was als Nächstes kommt, steht in der [Roadmap](docs/roadmap.md#stand-und-nächste-schritte-29112026).

Bitte beachte den [Verhaltenskodex](CODE_OF_CONDUCT.md).

## Grundregeln für alle Beiträge

1. **Keine echten Falldaten.** Reiche niemals echte Namen, Anschriften, Kundennummern, BG-Nummern, Aktenzeichen oder echte Behördenschreiben ein, auch nicht geschwärzt. Beispiele sind immer synthetisch. Ist dir das versehentlich passiert, melde es vertraulich (siehe [SECURITY.md](SECURITY.md)).
2. **Belegpflicht.** Jede Korrektur, Ablehnung oder neue Verbindung braucht eine nachvollziehbare Fundstelle mit Stand, etwa „§ 59 SGB II i. V. m. § 309 Abs. 2 SGB III, Stand 01.07.2026“.
3. **Rechte achten.** Keine geschützten Volltexte, Kommentare oder Lehrbuchauszüge Dritter übernehmen. Erfasst werden Zusammenhänge, eigene Beschreibungen und Verweise auf amtliche Quellen.
4. **Modell und Mensch trennen.** Ausgaben von Sprachmodellen dürfen nie als menschliche Fachprüfung gekennzeichnet werden.
5. **Allgemeine Rechtsinformation.** Beiträge beschreiben allgemeine Zusammenhänge, keine Beratung zu einem Einzelfall.

## Fachliche Beiträge

Du musst keinen Code schreiben. Öffne ein Issue mit:

- der betroffenen Verbindung oder dem Begriff,
- deiner Einschätzung: stimmt so, stimmt nicht, andere Beziehung, gilt nur eingeschränkt,
- der Fundstelle mit Stand,
- optional deiner Rolle (z. B. Sozialberatung, Anwaltschaft) und möglichen Interessenkonflikten.

Hinweise in Issues sind öffentlich und zählen nicht als Fachstimme. Das Formular in der [Demo](https://felixinberlin.github.io/MappingTheLaw/#paket) (eine Verbindung öffnen, dann „Diese Verbindung einschätzen“) ist zum Ausprobieren: Echte Stimmen nimmt das Projekt noch nicht an. Bitte reiche die erzeugte Datei nicht öffentlich ein. Den vertraulichen Weg beschreibt dieses Dokument, sobald er feststeht. Wie eine Prüfung abläuft, zeigt der [Leitfaden](docs/reviewer-guide.md).

## Technische Beiträge

- **Kleine, fokussierte Pull Requests.** Daten, Schemas und Code möglichst getrennt einreichen.
- **Aussagekräftige Commits** nach [Conventional Commits](https://www.conventionalcommits.org/de/v1.0.0/), z. B. `feat(core): …`, `fix(schema): …`, `docs: …`.
- **Tests für Statusregeln.** Jede Änderung an Regeln, die einen Prüfstatus ableiten, braucht Tests, besonders zu Belegpflicht, Streitfällen und veralteten Prüfungen.
- **Keine proprietären Abhängigkeiten im Kern.** Der Kern muss lokal, offline und ohne Cloud-Dienst oder kostenpflichtige KI-Schnittstelle laufen.

## Lizenz deiner Beiträge

Mit einem Beitrag stimmst du zu, dass Code unter der [Apache License 2.0](LICENSE) und Daten sowie Dokumentation unter [CC BY 4.0](DATA_LICENSE) veröffentlicht werden. Reiche nur ein, woran du die nötigen Rechte hast.
