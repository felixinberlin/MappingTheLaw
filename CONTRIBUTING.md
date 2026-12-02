# Mitwirken an Mapping the Law

Willkommen sind zwei Arten von Beiträgen: **fachliche Prüfung** (Sozialberatung, Sozialrecht) und **technische Weiterentwicklung** (Code, Schemas, Validierung, Dokumentation).

Code, offene Austauschformate und [Daten-Release 0.2.0](data/releases/0.2.0/) stehen bereit. Eine menschliche Fachprüfung steht noch aus. [Graph ausprobieren](docs/graph-ausprobieren.md) zeigt den Einstieg. Am meisten helfen derzeit Hinweise auf ungenaue Verbindungen, fehlende Voraussetzungen oder präzisere amtliche Fundstellen. Was als Nächstes ansteht, zeigt die Übersicht in der [README](README.md#wo-wir-stehen-und-was-noch-offen-ist) und im Detail die [Roadmap](docs/roadmap.md#stand-und-nächste-schritte).

Bitte beachte den [Verhaltenskodex](CODE_OF_CONDUCT.md).

Für den Weg vom Fundstellenhinweis bis in den nächsten Release gibt es eine [Anleitung mit Vorlage und lokalem Beispiel](docs/graph-weiterentwickeln.md).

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

Hinweise in Issues sind öffentlich und zählen nicht als Fachstimme. Das Formular im [Explorer](https://felixinberlin.github.io/MappingTheLaw/explorer/) und in der [Demo](https://felixinberlin.github.io/MappingTheLaw/#paket) (eine Verbindung öffnen, dann „Diese Verbindung einschätzen“) dient zum Ausprobieren: Echte Stimmen nimmt das Projekt noch nicht an. Bitte reiche die erzeugte Datei nicht öffentlich ein. Den vertraulichen Weg beschreibt dieses Dokument, sobald er feststeht (`E14`). Wie eine Prüfung in fünf Minuten abläuft, zeigt der [Leitfaden](docs/reviewer-guide.md).

## Technische Beiträge

- **Kleine, fokussierte Pull Requests.** Daten, Schemas und Code möglichst getrennt einreichen.
- **Aussagekräftige Commits** nach [Conventional Commits](https://www.conventionalcommits.org/de/v1.0.0/), z. B. `feat(core): …`, `fix(schema): …`, `docs: …`.
- **Tests für Statusregeln.** Jede Änderung an Regeln, die einen Prüfstatus ableiten, braucht Tests, besonders zu Belegpflicht, Streitfällen und veralteten Prüfungen.
- **Keine proprietären Abhängigkeiten im Kern.** Der Kern muss lokal, offline und ohne Cloud-Dienst oder kostenpflichtige KI-Schnittstelle laufen.

## Lizenz deiner Beiträge

Mit einem Beitrag stimmst du zu, dass Code unter der [Apache License 2.0](LICENSE) und Daten sowie Dokumentation unter [CC BY 4.0](DATA_LICENSE) veröffentlicht werden. Reiche nur ein, woran du die nötigen Rechte hast.
