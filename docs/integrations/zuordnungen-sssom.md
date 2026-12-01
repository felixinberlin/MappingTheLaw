# Zuordnungen (SSSOM)

> Stand 30.11.2026 · [Standardsplan (Englisch)](../standards-plan.md)

## Was es dem Graphen bringt

Ein gemeinsames Format für Aussagen wie „unser Begriff entspricht ungefähr diesem Begriff aus einem anderen Vokabular“: mit Begründung, Herkunft, Fassung und Prüfstand. FIM-Felder, schema.org und die EU-Vokabulare können es gemeinsam nutzen.

## Stand

Das Paket [`@mappingthelaw/term-links`](../../packages/term-links/README.md) ist umgesetzt und lokal getestet: Es prüft Zuordnungen (einschließlich der Regel, dass `skos:exactMatch` eine menschliche Prüfung erfordert) und schreibt sowie liest deterministisches SSSOM-1.0-TSV (`exportSssomTsv`, `parseSssomTsv`). `sssom-py` validiert die Zuordnungen des [synthetischen Standardsbeispiels](../../fixtures/synthetic-standards/README.md).

## Grenzen

Keine Zuordnung heißt nicht „es gibt keine Entsprechung“. „Genau gleich“ (`skos:exactMatch`) braucht immer eine Prüfung durch Menschen. Der Prüfstatus von Mapping the Law wird in der SSSOM-Spalte `other` übertragen (`mtl_review_status`, `mtl_reviewed_at`, `mtl_reviewed_source`).

## Nächster Schritt

Erste fachlich geprüfte Zuordnungen aufnehmen, etwa für FIM-Felder oder EU-Vokabulare.
