# Oberfläche

> **Entwurf vom 28.11.2026.** Leitlinien für die erste Oberfläche (Demo, später Explorer). Die Statusregeln stehen in [expert-voting.md](expert-voting.md), die Meilensteine in der [Roadmap](roadmap.md).

## Grundsätze

1. **Prüfpaket → eine Verbindung → nächste.** Das ist der ganze Ablauf. Eine Prüfung dauert wenige Minuten (siehe [Strang F](roadmap.md#strang-f-freiwillige-fachleute)).
2. **Vier Angaben je Verbindung, immer in dieser Reihenfolge:** Beleg mit Quellenstand, Geltungszeitraum, Modellbewertung, Fachstatus.
3. **Modellbewertung und Fachstatus stehen in getrennten Zeilen mit eigener Beschriftung.** Es gibt keinen gemeinsamen Wert und keine gemeinsame Farbe.
4. **Status nach Form, nicht nur nach Farbe:** ● offen, ◐ strittig, ✓ fachlich bestätigt, ✕ fachlich abgelehnt, ↻ veraltet. So bleibt der Status auch ohne Farbwahrnehmung lesbar (Ziel WCAG 2.2 AA).
5. **Lesbare Bezeichnungen statt Kennungen.** „hat Frist“ statt `HAS_DEADLINE`; die technische ID nur in einer Detailzeile.
6. **Konkrete Daten statt „aktuell“.** „Quellenstand 23.11.2026 · gilt seit 01.01.2005“.
7. **Keine Versprechen.** Keine Wörter wie „rechtssicher“, „garantiert“ oder „verifiziert“ für Daten, die keine Fachleute geprüft haben. Im Fuß jeder Seite: „Allgemeine Rechtsinformation, keine Rechtsberatung im Einzelfall.“
8. **Wenig Rahmen.** Eine obere Leiste statt Seitenleiste. Fortschrittsanzeigen, Community-Bereiche und Graph-Ansichten kommen später.

## Bildschirm 1: Prüfpaket (auch die erste, nur lesende Demo)

```text
┌ Mapping the Law · Demo ───────────── Prüfpaket · Suche · Über ┐
│                                                               │
│  Prüfpaket „Mitwirkung 1“ · 15 Verbindungen · 3 geprüft       │
│  ──────────────────────────────────────────────────────────── │
│  ● offen     Versagung → erfordert → schriftlicher Hinweis    │
│  ● offen     Versagung → erfordert → angemessene Frist        │
│  ◐ strittig  Nachholung → ermöglicht → nachträgliche Leistung │
│  ✓ bestätigt Antrag → löst aus → Angabe von Tatsachen         │
│  …                                       [Weiter prüfen →]    │
│                                                               │
│  Allgemeine Rechtsinformation, keine Rechtsberatung.          │
└───────────────────────────────────────────────────────────────┘
```

Die Demo zeigt nur diesen Bildschirm, ohne Abstimmen. Ein Klick auf eine Verbindung öffnet ihre Angaben (Beleg, Geltung, Modelle, Fachstatus) ohne Formular.

## Bildschirm 2: Eine Verbindung prüfen

```text
┌ Verbindung 4 von 15 ─────────────────────────────── [Überspringen] ┐
│                                                                    │
│  „Vor einer Versagung wegen fehlender Mitwirkung muss schriftlich  │
│   auf diese Folge hingewiesen werden.“                             │
│   Versagung  →  erfordert  →  schriftlicher Hinweis                │
│                                                                    │
│  Beleg      § 66 Abs. 3 SGB I ↗ · Quellenstand 23.11.2026          │
│  Gilt       seit 01.01.2005                                        │
│  Modelle    8 von 8 antwortenden stimmen zu (keine Fachprüfung)    │
│  Fachstatus offen · 1 von 3 nötigen Stimmen                        │
│                                                                    │
│  Ihre Einschätzung                                                 │
│  ○ Stimmt so                                                       │
│  ○ Stimmt nur eingeschränkt   → Eingrenzung, Fundstelle, Stand *   │
│  ○ Stimmt nicht               → Fundstelle, Stand *                │
│  ○ Andere Beziehung           → Beziehung, Fundstelle, Stand *     │
│  ○ Nicht mein Fachgebiet      (zählt nicht, nächste Verbindung)    │
│                                                                    │
│  Anmerkung (optional, keine Angaben aus Einzelfällen)              │
│  [                                                    ]            │
│                                                                    │
│  Allgemeine Einschätzung, keine Rechtsberatung.  [Stimme speichern]│
└────────────────────────────────────────────────────────────────────┘
```

- Die Aussage steht als Satz oben; die Verbindung `s → p → o` darunter, klein.
- Felder mit `*` erscheinen erst, wenn die Wahl sie verlangt, und sind dann Pflicht.
- „Nicht mein Fachgebiet“ ist **keine** Stimme und keine Enthaltung: Die Verbindung wird übersprungen und nicht gezählt.
- „Stimme speichern“ erzeugt die Stimmen-Datei als Vorschau und Download für einen Maintainer (Entscheidungen E4 und E14). Kein Konto, kein Server.
- Vor der ersten Stimme erscheint die Erklärung aus [expert-voting.md](expert-voting.md#erklärung-zur-stimme-entwurf-wird-fachlich-geprüft).

### Wahl in der Oberfläche und im Datenformat

| Beschriftung | Wert in der Stimmen-Datei | Pflichtangaben |
| --- | --- | --- |
| Stimmt so | `zustimmen` | – |
| Stimmt nur eingeschränkt | `eingrenzen` | Eingrenzung, Fundstelle, Quellenstand |
| Stimmt nicht | `ablehnen` | Fundstelle, Quellenstand |
| Andere Beziehung | `alternative` | vorgeschlagene Beziehung, Fundstelle, Quellenstand |
| Nicht mein Fachgebiet | keine Datei | – |

Die Enthaltung (`enthalten`) bleibt im Datenformat erhalten, braucht in der ersten Oberfläche aber keinen eigenen Knopf.

## Später

- Fortschritt je Person („Meine Beiträge“), sobald es Freiwillige gibt.
- Bildschirm „Änderungen“: Eine Norm ändert sich, nur die betroffenen Verbindungen werden erneut geprüft; sobald Drift und Release-Diff im Kern sind.
- Graph-Ansicht als Ergänzung zur Liste, nicht als Hauptansicht.
- Englische Oberfläche über Sprachdateien.
