# Release 0.7.0

Datenstand 2026-12-23 · Grundlage 0.6.0

- 269 Begriffe, 335 Normen und 837 Verbindungen (366 `governed_by`, 140 `related_to`, 101 `requires`). Begriffe und Normen sind unverändert.
- **Runde 11:** informierte Prüfung aller 89 `requires`-Verbindungen und von 41 Fällen für neue, je Fall eine gezählte Stimme von Google und eine von OpenAI. 19 Verbindungen kommen dazu, 4 werden `related_to`, 3 entfallen als Abkürzung eines längeren Weges. Kein Prüfer nahm einen der 5 Kontrollfälle an.
- **Zeiträume:** 3 Verbindungen enden mit ihrem Begriff. Eine weitere beginnt nach einer Entscheidung von Félix Martínez erst mit ihrem Begriff (R11-A82); das ist Datenpflege, kein Abstimmungsergebnis.
- **Belege:** 3 bestehende Verbindungen bekommen das Zitat, das beide gezählten Prüfer nennen. Auch Verbindungen, die `related_to` werden, können ein Zitat dazubekommen. Bei 21 Verbindungen steht jede Ausnahme oder entsprechende Anwendung als eigener Beleg mit Zitat.
- **Korrekturen vor der Veröffentlichung:** `codex-gpt-6` las den Entwurf, `claude-opus-5-6` prüfte die übernommenen Punkte am Gesetzestext. 5 von 24 angenommenen Verbindungen sind zurückgestellt, die Belege von 13 Verbindungen ergänzt oder erläutert. Das ist Datenpflege, keine Abstimmung; alle Gründe stehen in `review.json` unter `roundEleven.corrections`.
- **Widerspruch:** Bei 10 behaltenen Verbindungen nennt die Modellangabe jetzt unter `later`, wie viele gezählte Prüfer der Runde 11 sie behalten wollten. Die früheren Zahlen bleiben.
- **Offen:** Die Nachprüflisten stehen in `review.json` unter `roundEleven.followUp` und `roundEleven.corrections.open`.
- Alle 837 Aussagen bleiben fachlich offen (`expertVotes: 0`).
