# Release 0.8.0

Datenstand 2026-12-25 · Grundlage 0.7.0

- 269 Begriffe, 335 Normen und 838 Verbindungen (366 `governed_by`, 140 `related_to`, 101 `requires`, 63 `triggers`). Begriffe und Normen sind unverändert.
- **Runde 12:** informierte Prüfung aller 63 `triggers`-Verbindungen und von 52 Fällen für neue, dazu eine Nachabstimmung über 24 Fälle. Gezählt sind je Durchgang eine Stimme von Google und eine von OpenAI. 24 Verbindungen kommen dazu (eine davon `evidence_for`), 21 entfallen. 2 neue ersetzen ein `related_to` zwischen denselben Begriffen. Kein Prüfer nahm einen der 5 Kontrollfälle an.
- **Entscheidungen und Vorabprüfung vor Veröffentlichung:** 2 Verbindungen werden `related_to`, 5 angenommene sind zurückgestellt (R12-B06, B37, B47, B26, B44), 1 abgelaufene Verbindung mit widersprüchlichem Zitat entfällt (R12-A32), und 4 einstimmig angenommene Verbindungen dürfen denselben Satz wie `requires` in der Gegenrichtung tragen. Das sind keine Abstimmungsergebnisse.
- **Nicht geklärt:** 5 der 40 behaltenen `triggers` sind auch nach der Nachabstimmung strittig. Bei 6 nennt die Modellangabe unter `later`, wie viele gezählte Stimmen sie behalten wollten.
- **Zeiträume und Belege:** 2 Verbindungen bekommen einen Zeitraum, 1 ein neues Zitat. Bei 30 Verbindungen steht jede Ausnahme oder entsprechende Anwendung als eigener Beleg mit Zitat.
- **Neu in `review.json`:** Zu jeder `triggers`-Verbindung steht, wie die Folge eintritt (`effect`) und was sie in Gang setzt (`start`). `null` heißt: Die Prüfer waren sich nicht einig.
- **Offen:** `roundTwelve.corrections.open` in `review.json`.
- Alle 838 Aussagen bleiben fachlich offen (`expertVotes: 0`).
