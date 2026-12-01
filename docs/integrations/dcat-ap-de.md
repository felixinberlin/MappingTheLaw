# DCAT-AP.de

> Stand 01.12.2026 · [Standardsplan (Englisch)](../standards-plan.md)

## Was es dem Graphen bringt

Datenportale wie GovData können den Release finden und beschreiben.

## Stand

`dcatCatalog` in [`packages/open-data`](../../packages/open-data/README.md) erzeugt den Katalogeintrag nach DCAT-AP.de 3.0 / DCAT-AP 3.0.0. Die Tests (`packages/open-data/test/dcat.test.ts`) prüfen Dateigrößen und SHA-256-Prüfsummen direkt gegen Release 0.1.0; `uv run packages/open-data/test/verify-dcat.py` prüft die Ausgabe mit **pySHACL 0.40.2** gegen die festgehaltenen offiziellen DCAT-AP-3.0.0-Basisregeln (`schemas/shacl/external/dcat-ap-3.0.0.shacl.ttl`) samt Gegenproben sowie die DCAT-AP.de-Lizenz- und Namensnennungsfelder.

## Grenzen

Eine `dcatde:contributorID` vergibt das Portal, nicht wir. Die Daten aus FIM gehören nicht zum Eintrag. Eine Veröffentlichung braucht weiterhin ein festes Release-Tag (E7), die Prüfung im externen DCAT-AP.de-Validator (nach Freigabe) und die geplante Seite „Daten“.

## Nächster Schritt

Nach der Entscheidung zum Release-Tag (`data-v0.1.0`, E7) die festen Download-Adressen einsetzen und die Freigabe für den externen Validator einholen.
