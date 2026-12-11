# Austauschformat

Das Austauschformat aus [M1](../docs/roadmap.md#m1-werkzeug-und-austauschformat) verwendet [JSON Schema Draft 2020-12](https://json-schema.org/draft/2020-12). Die IDs unter `https://mappingthelaw.org/schemas/` sind Platzhalter zur Auflösung von Referenzen. `npm run validate` lädt alle Schemas lokal und prüft sowohl die synthetischen gültigen und ungültigen Beispiele unter [examples/](examples/) als auch alle veröffentlichten Daten unter [`data/`](../data/README.md).

Die Schemas beschreiben einzelne Einträge. Releases bündeln die Einträge in den Dateien aus dem [Release-Manifest](release-manifest.schema.json). Gegen das Schema für Stimmen werden eingereichte Dateien geprüft. Im Release validiert `#/$defs/releaseEntry` dieselben Felder und zusätzlich die laufende Nummer aus der Historie.

| Schema | Feld | Herkunft und Bedeutung |
| --- | --- | --- |
| Begriff | `id` | Schlüssel des Eintrags unter `concepts` in `semantic-graph-concepts`. |
| Begriff | `label`, `definition`, `validity` | Gleichnamige Felder aus der Begriffstabelle. `validity` kann unbekannt sein. |
| Begriff | entfällt | `documentType` gehört zur Anwendung. Die Tabelle `paragraphs` ist eine abgeleitete Zuordnung. |
| Norm | `key`, `fundstelle`, `title` | Schlüssel sowie `t` und optional `n` aus `normen`. |
| Norm | `url`, `quellenstand`, `quote` | `u`, `geprueftAm` und optional `q` aus `normen` nach Rechteprüfung. `url` verweist auf die amtliche Quelle. |
| Norm | `eli` | Neue optionale amtliche Kennung für M4. `unresolved` markiert einen geprüften, offenen Verweis. |
| Norm | entfällt | `d` verlinkt ein Drittangebot. `k` enthält einen Kurztext. `fassung` ist ein Freitext zur Fassung. |
| Relation | `id`, `legacyId` | Die neue ID leitet sich nur aus `s`, `p` und `o` ab. `legacyId` bewahrt die frühere Ledger-ID aus `semantic-graph-relations`. |
| Relation | `s`, `p`, `o`, `applicability` | Gleichnamige Felder aus `semantic-graph-relations`. `s` und `o` tragen die Präfixe `concept:` oder `norm:`. Die vier Modi geben an, welche Datumsgrenzen vorliegen. |
| Relation | `origin` | Neuer Herkunftsmarker gemäß M5. `imported` steht für Übernahmen, `authored` für neu formulierte Verbindungen. |
| Relation | `evidence` | Neue Belege aus amtlichen Quellen. Die Modellerläuterungen aus `semantic-graph-evidence` sind dafür ungeeignet. |
| Relation | `scope` | Optionaler Entwurf für den Geltungsbereich. Entscheidung E13 bleibt offen. |
| Relation | `curation.by`, `curation.on` | Aus `rank: reviewed` wird die Sichtung durch den Maintainer. `on` bleibt offen, wenn kein Sichtungsdatum vorliegt. |
| Relation | entfällt | `state` und die einzelnen `models` bleiben bei der Modellrunde. `endorsedBy`, `kept`, `humanDecision`, `via` und `combined` bleiben in der Herkunftsdokumentation. Der Fachstatus wird aus Fachstimmen abgeleitet. |
| Beleg | `normKey`, `fundstelle`, `quellenstand`, `note` | Neuer Beleg mit optionaler Normzuordnung und eigener Erläuterung. Fundstelle und Quellenstand sind Pflicht. |
| Modellbewertung | `relationId`, `profile`, `round` | Verweis auf die Relation und optionale Angaben zur Herkunft der Modellrunde. |
| Modellbewertung | `asked`, `answered`, `agree`, `carried`, `reject`, `counterProposal` | Zählungen aus den Modellantworten in `semantic-graph-relations.models` und dem Kontext aus `semantic-graph-votes`. `carried` zählt Zustimmung über eine Nachbarfrage. |
| Modellbewertung | `agreement`, `band`, `score`, `proposedBy` | `validity` wird zu `agreement`. Gewicht und Modellvorschlag kommen aus `t` und `proposedBy`. Modellbänder erhalten das Präfix `model_`. Das Quellenband `verified` entspricht `model_high`. |
| Fachstimme | `id`, `relationId`, `relationDigest`, `expertId` | Neue Felder für Verweise auf Relation, Fassung und Pseudonym. |
| Fachstimme | `choice`, `citation`, `alternativePredicate`, `scopeNote` | Neue Felder aus dem [Abstimmungsentwurf](../docs/expert-voting.md#ablauf-einer-stimme). Jede Ablehnung, Alternative und Eingrenzung braucht einen Beleg. Alternativen und Eingrenzungen brauchen ihre jeweilige Angabe. |
| Fachstimme | `confidence`, `comment`, `statement`, `sequence` | Optionale Selbsteinschätzung und allgemeine Erläuterung, Fassung der Erklärung und laufende Nummer. `sequence` erscheint erst im Release. |
| Fachleute | `id`, `displayName`, `role`, `verified`, `verification`, `conflictsOfInterest` | Neues Register mit Pseudonym, optionalem Anzeigenamen im Pseudonymformat, festen Auswahlwerten und einem Prüfvermerk für verifizierte Einträge. |
| Manifest | `format`, `release`, `domain`, `knownAt`, `license` | Neue Formatkennung und Metadaten des unveränderlichen Datenpakets. `knownAt` bezeichnet den Paketstand. |
| Manifest | `counts`, `files`, `derived`, `changes`, `diff` | Neue Zählungen, SHA-256-Prüfsummen und Dateiverweise. `derived` benennt die aus den anderen Dateien berechenbaren Ergebnisse. |
| ELI-Marker | `format`, `release`, `sources`, `summary`, `markers` | Neues Prüfergebnis von `npm run eli:markers` ([ELI und LegalDocML.de](../docs/integrations/eli-legaldocml.md#eli-marker)): je Norm das Element einer von einer Person gespeicherten amtlichen RIS-Datei, deren SHA-256 und ob das Zitat in genau diesem Element steht. Eine Adresse mit Prüfung, keine Fachprüfung; `norms.json` bleibt unverändert. Noch kein Teil eines Releases. |

Der Validator (`scripts/validate.mjs`) wertet die Formate `date` und `uri` als Assertionen aus und prüft darüber hinaus die Reihenfolge von Datumsgrenzen, aufgelöste Referenzen, Zählsummen, unterschiedliche Beziehungstypen bei Alternativen, SHA-256-Prüfsummen und den Inhalt aller im Release-Manifest referenzierten Dateien. Die Dateien unter `examples/` testen einzelne Schemafälle; die Beispiel-Modellbewertung zeigt ihre eigene Form unabhängig von einem Release.
