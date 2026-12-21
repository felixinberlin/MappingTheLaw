# Architekturentscheidung: Vier-Zustände-Grenze und offene Wertungsfragen

> Stand 21.12.2026 · Status: angenommen · Bezug: [Datenmodell](../data-model.md), [Review transfer](../notes/review-transfer.md), [LegalRuleML-Kriterien (S14)](../notes/s14-legalruleml-rules.md)

## 1. Kontext und Grundsatz

Mapping the Law stellt Recht als überprüfbaren Wissensgraphen mit Quellen, Geltungszeiträumen und getrenntem Prüfstatus dar. Der Kern (`@mappingthelaw/core`) führt keine Einzelfallprüfung durch (RDG) und bleibt ein deklaratives, deterministisches Fundament ohne eingebettete Regelbewertung für konkrete Fälle.

Bestehende Kern-Schemas (`concept.schema.json`, `relation.schema.json`, `norm.schema.json`) werden nicht um spekulative Bewertungs-Flags erweitert. Stattdessen hält diese Entscheidung verbindlich fest, welche vier Zustände im Kern, in den Standard-Exporten und in nachgelagerten Anwendungen getrennt bleiben.

## 2. Vier streng getrennte Zustände

| Zustand | Bedeutung | Repräsentation im Projekt |
| --- | --- | --- |
| **1. Deterministisch / tatbestandlich** | Eindeutige Ableitung aus geprüften Rechtsquellen und bekannten Tatsachen | Nur nach `expertStatus === "fachlich_bestaetigt"`, `evidenceStatus === "geprueft"` und eindeutigem Geltungszeitraum (siehe [S14](../notes/s14-legalruleml-rules.md)) |
| **2. Fehlende Tatsachen (`unknown`)** | Eine notwendige Angabe oder ein Zeitraum fehlt oder ist fehlerhaft formatiert | Dreiwertige Rückgabe in `relationsAt` (`applies` / `does_not_apply` / `unknown`), in `checkCitationsAgainstRelease` und in `@mappingthelaw/ruml` |
| **3. Offene Wertungsgrenze (unbestimmte Rechtsbegriffe und Ermessen)** | Der Gesetzestext verlangt eine menschliche Abwägung im Einzelfall | Keine automatische Entscheidung durch den Graphen oder Sprachmodelle; ausdrückliche Rückfrage an eine Fachperson oder Enthaltung |
| **4. Strittig, abgelöst oder ungeprüft** | Offener Fachstatus, konkurrierende Positionen, Modelluneinigkeit oder widersprüchliche Zeiträume | `expertStatus` (`offen`, `strittig`, `fachlich_abgelehnt`, `korrektur_vorgeschlagen`), `shouldAbstain`, `diffRelationsBetweenDates` und `inspectRelationPeriods` |

### Keine stille Umdeutung fehlender Angaben

Fehlende Tatsachen oder fehlende Geltungsdaten dürfen nicht stillschweigend als `false` bzw. `does_not_apply` behandelt werden (*Negation-as-Failure*). Ebenso stuft `checkCitationsAgainstRelease` eine Fundstelle nur dann als `superseded_at_date` ein, wenn alle verknüpften Verbindungen `does_not_apply` liefern und keine Verbindung auf `unknown` steht.

### Unbestimmte Rechtsbegriffe vs. behördliches Ermessen

Innerhalb der offenen Wertungsgrenze (Zustand 3) unterscheiden nachgelagerte Anwendungen zwei rechtlich verschiedene Kategorien:

- **Unbestimmte Rechtsbegriffe** (gerichtlich voll überprüfbar): z. B. *wichtiger Grund* (§§ 31, 32 SGB II), *Angemessenheit* (§ 22 Abs. 1 SGB II) oder *außergewöhnliche Härte* (§ 31a Abs. 3 SGB II).
- **Behördliches Ermessen** (gerichtlich nur eingeschränkt überprüfbar, § 54 Abs. 2 SGG): etwa *Kann*-Entscheidungen im Sinne des § 39 SGB I.

Beide Fälle bleiben außerhalb automatischer Graph-Schlussfolgerungen. Ein Graph kann einschlägige Normen, Fristen und mögliche Gegenpositionen benennen; die Abwägung selbst liegt bei Menschen.

### Zeitliche Übergänge bleiben sichtbar

Wie die Untersuchung [Review transfer](../notes/review-transfer.md) zeigt, können Kanten- und Begriffszeiträume an Stichtagen wie dem 01.07.2026 auseinanderfallen. `diffRelationsBetweenDates` trennt Übergänge (`activated`, `expired`, `unchangedActive`, `unchangedInactive`, `unspecifiedOrUnknown`), und `inspectRelationPeriods` meldet Zeitraum-Widersprüche zwischen Kante und Begriffsendpunkten als Prüfhinweis. Keine der beiden Funktionen löscht Kanten oder legt eine Rechtsauslegung fest.

## 3. Folgen für Kern, Standards und Anwendungen

- **Enthaltungspflicht:** `shouldAbstain` bleibt die verbindliche Schnittstelle vor fachlich verantworteten Aussagen. Modellbewertungen erzeugen keinen bestätigten Fachstatus.
- **Standard-Exporte:** RDF/JSON-LD-Exporte geben Verbindungen nur als qualifizierte Aussagen (`rdf:Statement`) mit Status aus; `LegalRuleML`-Code (S14) wartet weiterhin auf bestätigte Regeln und fachliche Begleitung.
- **Nachgelagerte Regel- und Beratungswerkzeuge:** Werkzeuge auf Basis von `@mappingthelaw/ruml` oder `@mappingthelaw/core` kennzeichnen fehlende Tatsachen (`unknown`), offene Wertungsfragen und unbestätigte Kanten getrennt.
- **Zitierprüfung:** `checkCitationsAgainstRelease` gibt für jeden Treffer `linkedRelationCount` und `checkedEvidenceCount` aus und weist aus, dass der Abgleich technisch erfolgt.

## 4. Vorrangige Verfahrensnormen für die weitere ELI-/LegalDocML-Abdeckung

Sobald die amtlichen XML-Fassungen weiterer Gesetze über die dokumentierten Schnittstellen (Entscheidung E27) bereitstehen, sind folgende 13 Verfahrensnormen vorrangig aufzulösen, da viele Beziehungen des Graphen auf ihnen aufbauen:

- **SGB X:** §§ 24, 25, 33, 44, 45, 48, 50
- **SGG:** §§ 66, 83, 84, 86a, 86b, 88

## 5. Was diese Entscheidung bewusst nicht tut

- Sie ändert keine JSON-Schemas und keine veröffentlichten Daten-Releases.
- Sie bewertet keine konkrete Rechtsfrage und ersetzt keine Fachprüfung durch Juristinnen, Juristen oder Beratungsstellen.
- Sie führt keine zusätzlichen Abhängigkeiten in `@mappingthelaw/core` ein.
