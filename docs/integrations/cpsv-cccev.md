# CPSV-AP und CCCEV

> Stand 01.12.2026 · [Standardsplan (Englisch)](../standards-plan.md)

## Was es dem Graphen bringt

Beschreibt Leistungen, Voraussetzungen und Nachweise so, dass sie europaweit lesbar sind. Zusammen mit FIM: Norm → Leistung → Voraussetzung → Nachweis.

## Stand

- [`packages/cpsv`](../../packages/cpsv/README.md) (`@mappingthelaw/cpsv`) erzeugt CPSV-AP-3.1.0-RDF für geprüfte Leistungen (`cpsv:PublicService`, `m8g:PublicOrganisation`, `eli:LegalResource`). Fehlende Pflichtfelder wie Beschreibung oder zuständige Stelle werden gemeldet und nie erfunden (bei den drei FIM-Beispielen aus `data/links/fim-beispiele.json` meldet die Prüfung `missing_description` und `missing_competent_authority` und gibt keine unvollständigen Einträge aus).
- [`packages/cccev`](../../packages/cccev/README.md) (`@mappingthelaw/cccev`) erzeugt CCCEV-2.1.0-RDF (`m8g:Requirement`, `m8g:ReferenceFramework`, `m8g:EvidenceTypeList`, `m8g:EvidenceType`) ausschließlich für ausdrücklich fachlich geprüfte Einträge (`review.status === "reviewed"`) und bleibt auf synthetische Beispiele beschränkt.
- `uv run packages/cpsv/test/verify-cpsv.py` und `uv run packages/cccev/test/verify-cccev.py` prüfen die Ausgaben mit **pySHACL 0.40.2** gegen die festgehaltenen offiziellen EU-SHACL-Regeln unter `schemas/shacl/external/` (CPSV-AP 3.1.0 und CCCEV 2.1.0, CC BY 4.0) inklusive absichtlicher Gegenproben.

## Grenzen

Eine Verbindung „setzt voraus“ (`requires`) ist nicht automatisch eine Voraussetzung im Sinne von CCCEV. Fehlende Pflichtangaben werden gemeldet und nicht ergänzt. Reale Nachweisketten brauchen fachlich geprüfte Zuordnungen und geklärte FIM-Nutzungsrechte (E25).

## Nächster Schritt

Eine reale FIM-Leistung mit belegter zuständiger Stelle und fachlich geprüften Nachweisanforderungen verknüpfen, sobald Rechte und Fachprüfung vorliegen.
