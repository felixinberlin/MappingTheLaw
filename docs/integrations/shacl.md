# SHACL

> Stand 01.12.2026 · [Standardsplan (Englisch)](../standards-plan.md)

## Was es dem Graphen bringt

Andere können mit Standardwerkzeugen und ohne unseren Code prüfen, ob eine RDF-Datei richtig aufgebaut ist. Dabei fällt zum Beispiel auf, wenn ein Fachstatus fehlt oder eine Verbindung als einfache Tatsache in der Datei steht.

## Ausprobieren: der Türsteher für Daten

Ein Türsteher prüft, ob jemand einen Ausweis dabeihat. Ob die Geschichte dazu stimmt, weiß er nicht. Die Demo zeigt das unter `#standards/s7` mit der erfundenen „Pfannkuchenverordnung“. Eine verkehrte, aber ordentlich aufgebaute Aussage kommt dort hinein. **Eine gültige Datei kann trotzdem falsch sein.**

## Eine Datei selbst prüfen

`graph.ttl` und `release.shapes.ttl` stehen auf der Datenseite des Releases. Mit [uv](https://docs.astral.sh/uv/) reicht ein Befehl:

```sh
uvx --from "pyshacl==0.40.2" pyshacl -s release.shapes.ttl graph.ttl
```

Die Ausgabe nennt je Fehler die Regel und eine deutsche Erklärung. Der Befehl endet mit 0, wenn die Datei alle Regeln einhält, und mit 1, wenn nicht.

## Stand

Die Regeln stehen in [`schemas/shacl`](../../schemas/shacl): 30 für den Release und 7 für Stimmen im PROV-O-Export. Sie nutzen nur SHACL Core, damit auch andere SHACL-Werkzeuge sie ausführen können. Getestet sind sie bisher nur mit pySHACL.

Die Regeln prüfen unter anderem:

- Jede Verbindung hat genau einen bekannten Fachstatus. Keine steht zusätzlich als einfache Tatsache in der Datei.
- „ist geregelt in“ führt zu einer Norm. Alle anderen Beziehungsarten führen zu einem Begriff.
- Der Prüfstand `geprueft` braucht eine am Gesetzestext geprüfte Fundstelle. Eine Nennung durch ein Modell reicht nicht.
- Modellwerte und Antworten einzelner Modelle stehen nicht an einer Verbindung.
- Ein Einwand braucht eine Fundstelle mit Quellenstand. Erfundene Stimmen sind als erfunden gekennzeichnet.

Nach `npm run build:packages` prüft `uv run schemas/shacl/verify.py` die Regeln mit pySHACL 0.40.2 und RDFLib 7.6.0:

- Die Regeldateien sind gültiges SHACL.
- Release 0.1.0 und 0.2.0 halten als Turtle und als JSON-LD alle Regeln ein. Für 0.2.0 beim Aufruf `MTL_RELEASE=data/releases/0.2.0` setzen. Beide Releases haben leere Stimmdateien. Die Regeln für Stimmen werden deshalb mit erfundenen Stimmen geprüft.
- **Jede Regel wird absichtlich verletzt.** Alle 73 Fehler werden gefunden, und keine unbeteiligte Regel schlägt an.
- **Eine leere oder fremde Datei wird abgelehnt.** Ohne eigene Regeln dafür käme sie durch, weil es nichts zu prüfen gibt.
- Neun dieser Fehler haben wir auch in die JSON-Dateien eingebaut. `npm run validate` lehnt sie ebenfalls ab.

## Grenzen

- **SHACL prüft die Form, nicht das Recht.** Auch einen vertauschten Oberbegriff erkennt es nicht, wenn beide Enden Begriffe sind.
- **Ein eingetragener Fachstatus ist kein Beweis für eine Prüfung.** Den Status aus Stimmen leitet nur der Kern ab.
- Die Regeln gelten für Release-Dateien und sind absichtlich streng. Eigene Begriffe aus [`packages/skos`](skos.md) prüft `checkSkos`.
- SHACL und `npm run validate` prüfen nicht dasselbe. `npm run validate` prüft zum Beispiel auch Prüfsummen. Das JSON-Schema erlaubt bei Normen jeden `https`-Link. Der RDF-Export und die SHACL-Regel erlauben nur gesetze-im-internet.de.
- Die Rechte an den Daten kann SHACL nicht prüfen. Eine Lizenzangabe ist noch keine Freigabe.
- Die Adressen der Regeln unter `mappingthelaw.org` sind vorläufig und lassen sich nicht aufrufen.

## Nächster Schritt

Die Regeln mit einem zweiten SHACL-Werkzeug ausführen.
