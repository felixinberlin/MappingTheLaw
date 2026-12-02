# Fachabstimmung

> **Entwurf vom 28.11.2026.** Werte wie Quorum und Rollenvielfalt hängen an den offenen Entscheidungen E3–E7 und E13 der [Roadmap](roadmap.md#offene-entscheidungen). Dieser Text ist keine Rechtsberatung; der Einwilligungstext wird vor der ersten echten Stimme fachlich geprüft (E6).

Fachleute aus Sozialberatung und Sozialrecht prüfen einzelne Verbindungen des Graphen. Aus ihren Stimmen wird ein **Fachstatus** berechnet. Er steht neben der Bewertung durch Sprachmodelle und wird nie mit ihr vermischt.

## Ausgangslage

Der Graph ist in mehreren Runden mit einem System aus Sprachmodell-Agenten entstanden. Mehrere Modelle haben jede Verbindung unabhängig bewertet, gewichtet nach ihrer bisherigen Treffsicherheit. Jede Runde wurde besser, und viele Verbindungen sind inhaltlich zutreffend. Trotzdem gilt:

- **Bisher hat keine Fachperson den Graphen geprüft.** Jede Verbindung startet mit dem Fachstatus „Noch offen“.
- Der Maintainer hat Verbindungen gesichtet und Modellvorschläge angenommen oder verworfen. Das ist **Pflege, keine Fachprüfung**: Er ist kein Rechtsexperte.
- Genau deshalb gibt es die Fachabstimmung. Sie braucht Freiwillige; wie wir sie gewinnen und begleiten, steht in der [Roadmap](roadmap.md#strang-f-freiwillige-fachleute).

**Warum das den Fachleuten Arbeit spart.** Die Modellrunden haben den Graphen schon stark vorgefiltert. Der Stand 23.11.2026 (Release 0.1.0) enthielt 668 Verbindungen. Bei 600 davon haben alle antwortenden Modelle zugestimmt (bei 580 haben mindestens drei Modelle geantwortet), bei 68 waren sie uneinig, und 29 sind im Ausgangsbestand als uneinig markiert (`validity: disputed`; 21 davon liegen in der Gruppe der 600). Als Zustimmung zählt auch eine Antwort aus einer Nachbarfrage, die genau diese Beziehungsart nennt ([Methode](model-method.md#2-die-gewichtete-fassung)). 132 Verbindungen, die die Agenten abgelehnt haben, sind gar nicht erst im Graphen; 88 Antworten aus einem Antwortpaket wurden ausgeschlossen („quarantined“). Release 0.2.0 enthält zusätzlich [maschinell abgeglichene Gesetzeszitate und Modell-Gegenproben](../data/reviews/release-0.2.0/README.md). Sie prüfen einen weit entwickelten, belegten Entwurf und können sich auf die Stellen konzentrieren, an denen die Modelle uneinig waren. Wie oft der Entwurf zutrifft, ist noch nicht gemessen: Das zeigt erst eine Stichprobe mit Fachleuten (siehe [Roadmap, Strang F](roadmap.md#strang-f-freiwillige-fachleute)). Bis dahin ist Modellübereinstimmung ein Hinweis, kein Beweis.

Drei Arten von Bewertung bleiben in Daten und Oberfläche getrennt:

| Ebene | Wer | Beispiel in der Oberfläche | Zählt für den Fachstatus |
| --- | --- | --- | --- |
| Modellbewertung | Sprachmodell-Agenten | „Modelle: 8 von 8 antwortenden stimmen zu (keine Fachprüfung)“ | nein |
| Sichtung | Maintainer | „Vom Projekt gesichtet am 23.11.2026 (keine Fachprüfung)“ | nein |
| Fachprüfung | geprüfte Fachleute | „Fachlich bestätigt: 3 Fachleute, 3 Rollen, Stand 23.11.2026“ | ja |

Beim Import aus dem Ausgangsbestand wird `rank: reviewed` zur Sichtung und `rank: supported` zur Modellbewertung. Das Modellband `verified` aus dem Bewertungsprofil wird umbenannt (z. B. `model_high`), damit es nie wie eine geprüfte Fachperson aussieht. Stimmt ein Maintainer ab, ohne als Fachperson geprüft zu sein, zählt seine Stimme wie jede ungeprüfte Stimme nur als Hinweis.

## Ablauf einer Stimme

1. Eine geprüfte Fachperson wählt **eine** Verbindung, z. B. „Versagung wegen fehlender Mitwirkung *requires* schriftlicher Hinweis auf die Folgen“.
2. Sie wählt eine Antwort:

| Wahl | Bedeutung | Pflichtangaben |
| --- | --- | --- |
| `zustimmen` | Stimmt so | – |
| `ablehnen` | Stimmt nicht | Fundstelle und Quellenstand |
| `alternative` | Andere Beziehung | Fundstelle, Quellenstand, vorgeschlagene Beziehung (nicht dieselbe) |
| `eingrenzen` | Gilt nur eingeschränkt | Fundstelle, Quellenstand, Beschreibung der Eingrenzung |
| `enthalten` | Enthaltung | – |

3. Die Stimme hält den **Digest** der Verbindung fest, wie sie beim Abstimmen aussah. Ändert sich die Verbindung, der Geltungsbereich (E13) oder eine Fundstelle oder ein Quellenstand ihrer Belege, ist die Stimme veraltet.
4. Ein Maintainer prüft die Stimmen-Datei (Schema, Falldaten-Scan) und übernimmt sie per Pull Request.

## Statusregeln

| Regel | Wirkung |
| --- | --- |
| Je Person zählt nur die letzte Stimme zu einer Verbindung | Meinungsänderung ersetzt die frühere Stimme |
| Stimme mit fehlender Pflichtangabe | ungültig, zählt nicht |
| Digest weicht ab | **veraltet**: sichtbar, zählt nicht |
| Person nicht geprüft | **Hinweis**: sichtbar, zählt nicht |
| Weniger als das Quorum an entscheidenden Stimmen (Enthaltungen zählen nicht) | Noch offen |
| ≥ 2/3 zustimmen, kein belegter Einwand, Rollenvielfalt erfüllt | Fachlich bestätigt |
| ≥ 2/3 zustimmen, kein belegter Einwand, Rollenvielfalt **nicht** erfüllt | Noch offen: es fehlt eine weitere Rolle |
| ≥ 2/3 zustimmen, aber mindestens ein belegter Einwand | **Strittig**: Widerspruch wird nicht überstimmt |
| ≥ 2/3 ablehnen | Fachlich abgelehnt |
| ≥ 2/3 andere Beziehung oder Eingrenzung | Korrektur vorgeschlagen |
| sonst | Strittig |

Vorschlag für E5: Quorum 3, Mehrheit 2/3, für „bestätigt“ mindestens zwei verschiedene Rollen.

### Beispiele

| Stimmen (alle geprüft, aktuell) | Status | Warum |
| --- | --- | --- |
| Sozialberatung ✓, Anwaltschaft ✓, Wissenschaft ✓ | Fachlich bestätigt | Quorum, Mehrheit, drei Rollen |
| Sozialberatung ✓, Sozialberatung ✓, Sozialberatung ✓ | Noch offen | Rollenvielfalt fehlt |
| ✓, ✓, Eingrenzen (mit Beleg) | Strittig | belegter Einwand bleibt sichtbar |
| ✓, ✓, Enthaltung | Noch offen | nur 2 entscheidende Stimmen |
| Ablehnen, Ablehnen, ✓ | Fachlich abgelehnt | 2/3 lehnen ab |
| ✓, ✓, ✓ auf alte Fassung | Noch offen | alle drei veraltet |
| ✓, ✓ (geprüft), ✓ (ungeprüft) | Noch offen | ungeprüfte Stimme ist nur Hinweis |

Ein einzelner belegter Einwand verhindert „bestätigt“. Das ist gewollt. Maintainer bearbeiten jeden Einwand: Sie übernehmen ihn (die Verbindung ändert sich, alle Stimmen veralten) oder dokumentieren, warum die Verbindung bleibt. Der Status bleibt dann strittig, bis neue Stimmen vorliegen.

Anwendungen prüfen eine berechnete Bewertung mit `shouldAbstain(relation, assessment)`. Die Bewertung enthält `relationId`, `relationDigest` und `status`. Eine bestätigte ältere Fassung liefert nach einer Änderung eine Enthaltung mit dem Grund `fassung_geaendert`. Bei einer Enthaltung gibt der Kern außerdem einen kurzen deutschen Satz zurück.

## Datenformat

**Stimme** (`data/votes/<jahr>/<id>.json`, Schema `schemas/expert-vote.schema.json`)

```json
{
  "id": "vote-01J9Q8M3ZK",
  "relationId": "rel:sha256:3f9c…",
  "relationDigest": "sha256:8a41…",
  "expertId": "exp-0b9d",
  "choice": "eingrenzen",
  "scopeNote": "Zusätzlich muss eine angemessene Frist gesetzt worden sein.",
  "citation": {
    "normKey": "sgb1_66",
    "fundstelle": "§ 66 Abs. 3 SGB I",
    "quellenstand": "2026-11-23"
  },
  "confidence": "hoch",
  "statement": "allgemeine-einschaetzung-v1"
}
```

- Kein Name, kein Konto, keine E-Mail-Adresse. Nur das Pseudonym `expertId`.
- `statement` verweist auf die Fassung der Erklärung, der die Person zugestimmt hat (siehe unten).
- `comment` ist eine optionale allgemeine Erläuterung. Die Prüfung auf mögliche Falldaten erfasst auch `scopeNote` und den Freitext im Beleg.
- Die Reihenfolge der Stimmen ergibt sich aus der Git-Historie (Position im First-Parent-Verlauf), nicht aus einem Feld, das der Client setzt, und nicht aus Commit-Zeiten, die sich bei Rebase oder Cherry-Pick ändern. Im Release steht sie als laufende Nummer je Stimme. Die Commit-Zeit dient nur der Anzeige.
- Der technische Entwurf des Dateispeichers ordnet neue Stimmen ab ihrem Eintritt in den First-Parent-Verlauf ein. Bei mehreren Dateien im selben Commit entscheidet vorläufig die Pfadreihenfolge. Eine Änderung an einer vorhandenen Datei lässt deren Einordnungsnummer stehen. Der Adapter erfasst die Änderung separat.
- `relationDigest` ist SHA-256 über das kanonische JSON (RFC 8785) von `s`, `p`, `o`, `applicability`, dem Geltungsbereich `scope` (falls E13 ihn einführt) und Fundstelle plus Quellenstand jedes Belegs. Der Prototyp hasht nur `s`, `p`, `o` und den Geltungszeitraum; eine korrigierte Fundstelle würde dort Stimmen nicht veralten lassen. Vor dem Hashen werden Texte vereinheitlicht (Unicode NFC, Leerraum einschließlich geschützter Leerzeichen als ein Leerzeichen), Belege dedupliziert und sortiert, und fehlende, leere oder `null`-Angaben gleich behandelt. So veralten Stimmen nur bei einer inhaltlichen Änderung, nicht durch Umsortieren oder Formatierung.

**Eintrag im Fachleute-Register** (`data/experts/<id>.json`)

```json
{
  "id": "exp-0b9d",
  "displayName": "exp-0b9d",
  "role": "wissenschaft",
  "verified": true,
  "verification": { "method": "institution-confirmation", "by": "maintainer-1", "on": "2026-12-03" },
  "conflictsOfInterest": "keine_angegeben"
}
```

`displayName` ist das Pseudonym, wenn die Person keinen Namen veröffentlichen möchte. Ein echter Name erscheint nur auf ausdrücklichen Wunsch. `role` und `conflictsOfInterest` sind feste Auswahlwerte, kein Freitext: Ein freier Text über Stelle oder Träger kann ein Pseudonym verraten. Einzelheiten zu Interessenkonflikten kennt nur der Maintainer.

## Prüfung der Fachleute

| Rolle | Mögliche Prüfung | Was gespeichert wird |
| --- | --- | --- |
| Anwaltschaft | Abgleich mit dem Bundesweiten Amtlichen Anwaltsverzeichnis | Methode, Datum, prüfende Person |
| Sozialberatung | Bestätigung der Beratungsstelle oder des Trägers | Methode, Datum, prüfende Person |
| Wissenschaft | Bestätigung der Hochschule oder Veröffentlichungsliste | Methode, Datum, prüfende Person |
| Verwaltung | Bestätigung der Beschäftigung; Stimme ausdrücklich als persönliche Einschätzung | Methode, Datum, prüfende Person |

Nachweise (Mails, Ausweise, Bestätigungen) werden nach der Prüfung gelöscht und nie ins Repository übernommen. Die Zuordnung Pseudonym ↔ Person führen die Maintainer außerhalb des Repositorys.

## Datenschutz

- **Rechtsgrundlage:** Einwilligung (Art. 6 Abs. 1 lit. a DSGVO) mit Information nach Art. 13 DSGVO: was veröffentlicht wird, wo, wie lange, wie man widerruft.
- **Löschen trotz Git:** Eine Git-Historie lässt sich praktisch nicht zurücknehmen. Deshalb steht im Repository nur das Pseudonym. Bei Widerruf (Art. 7 Abs. 3) oder Löschwunsch (Art. 17) löschen die Maintainer die Zuordnung und ersetzen einen veröffentlichten Namen durch das Pseudonym. Die Stimme bleibt ohne Personenbezug für die Maintainer erhalten oder wird, wenn gewünscht, entfernt und im nächsten Release nicht mehr gezählt.
- **Einreichung durch Maintainer:** Stimmen werden von Maintainern committet, nicht von den Fachleuten selbst. So steht kein persönliches GitHub-Konto dauerhaft in der Historie.
- **Keine Falldaten:** Freitextfelder werden automatisch auf BG- und Kundennummern, Aktenzeichen, Geburtsdaten, Anschriften, Telefonnummern, IBAN und E-Mail-Adressen geprüft, danach von einem Maintainer gelesen. Rechtliche Begriffe wie „Arbeitsweg 2,5 Stunden“ oder „Rechtsweg“ gelten nicht als Anschrift.
- **Keine stillen Verluste:** Eine Stimme mit einem Pseudonym, das nicht im Register steht, erscheint in der Auswertung als ungültig (`unknown_expert`), statt zu verschwinden.

## Erklärung zur Stimme (Entwurf, wird fachlich geprüft)

> Ich gebe eine allgemeine fachliche Einschätzung zu einer abstrakten Verbindung ab, in eigener Verantwortung und nicht für meinen Arbeitgeber oder Auftraggeber. Ich mache keine Angaben aus konkreten Fällen und verwende keine Informationen, die einer Verschwiegenheitspflicht unterliegen. Meine Einschätzung ist keine Rechtsberatung im Einzelfall. Ich bin einverstanden, dass sie unter meinem Pseudonym veröffentlicht wird, und kann diese Einwilligung jederzeit widerrufen.

Hintergrund: Abstrakte Aussagen an die Allgemeinheit sind keine Rechtsdienstleistung (§ 2 Abs. 1 und Abs. 3 Nr. 5 RDG). Für Beschäftigte der Verwaltung gelten Sozialgeheimnis (§ 35 SGB I) und dienstliche Verschwiegenheit, für die Anwaltschaft § 43a BRAO. Die Erklärung hält beides fest.

## Sicherheit

| Bedrohung | Gegenmaßnahme |
| --- | --- |
| Erfundene Fachleute | nur geprüfte Stimmen zählen; Prüfvermerk mit Methode |
| Absprache weniger Personen | Quorum und Rollenvielfalt (E5); Interessenkonflikte als Kategorie sichtbar |
| Nachträglich geänderte Stimmen-Datei | signierte Commits und signierter Release-Tag mit Prüfsummen aller Stimmen (E7). Eine Prüfsumme allein ist kein Schutz, weil sie jeder neu berechnen kann. |
| Gefälschte Zeitstempel | Reihenfolge nach Git-Historie statt Zeitstempel |
| Veraltete Zustimmung nach Gesetzesänderung | Digest enthält Quellenstände; Drift-Erkennung aus dem Prüfprotokoll |
| Druck auf benannte Personen | Pseudonym als Standard |

## Abgrenzung zur Modellbewertung

Bewertungen durch Sprachmodelle stehen in `model-assessment`-Dateien, nicht in `data/votes/`. Diese Regeln lesen sie nie. In Oberflächen erscheinen beide nebeneinander mit eigener Beschriftung, z. B. „Modelle: 8 von 8 antwortenden stimmen zu (keine Fachprüfung)“.
