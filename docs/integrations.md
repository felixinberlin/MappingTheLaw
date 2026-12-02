# Standards und Integration

## Alle Integrationen

Die Datenseite im Browser und die Quelldateien im Repository verwenden dieselbe Release-Nummer. RDF und JSON-LD geben jede Verbindung als qualifizierte Aussage mit Fachstatus aus.

| Integration | Zweck |
| --- | --- |
| [JSON-LD](integrations/json-ld.md) und [RDF/OWL](integrations/rdf-owl.md) | Graph mit Richtung, Belegen und Fachstatus austauschen |
| [SHACL](integrations/shacl.md) und [SPARQL](integrations/sparql.md) | Struktur prüfen und Aussagen abfragen |
| [schema.org](integrations/schema-org.md), [OpenAPI](integrations/openapi.md) und [DCAT-AP.de](integrations/dcat-ap-de.md) | Datensatz, Abruf und Katalogeintrag beschreiben |
| [ELI und LegalDocML.de](integrations/eli-legaldocml.md) | Amtliche Kennungen und Fassungen zuordnen. In den veröffentlichten Releases steht ELI auf `unresolved`. |
| [FIM](integrations/fim.md) und [CPSV-AP/CCCEV](integrations/cpsv-cccev.md) | Normen mit Verwaltungsleistungen verbinden und Kriterien beschreiben |
| [SKOS](integrations/skos.md) und [SSSOM](integrations/zuordnungen-sssom.md) | Begriffe und Zuordnungen zu Vokabularen austauschen |
| [PROV-O](integrations/prov-o.md) | Herkunft von Fachstimmen und Fassungen darstellen |
| [Neo4j und Cypher](integrations/cypher.md) | Release in eine Graphdatenbank importieren |
| [LegalRuleML](integrations/legalruleml.md) | Fachlich bestätigte Regeln darstellen. Bisher gibt es ein synthetisches Beispiel. |

## Daten und Downloads

Die [Datenseite für 0.2.0](https://felixinberlin.github.io/MappingTheLaw/data/releases/0.2.0/) bietet JSON-LD, Turtle, N-Triples und eine importierbare Explorer-Datei. Die [Datenseite für 0.1.0](https://felixinberlin.github.io/MappingTheLaw/data/releases/0.1.0/) bleibt erreichbar. Der Build erzeugt die Exporte aus den versionierten Quelldateien auf [`data/releases/`](../data/README.md).

CSV, Cypher und PROV-O stehen lokal zur Verfügung. Für die Veröffentlichung eines DCAT-AP.de-Katalogeintrags fehlen noch feste, getaggte Distributionsadressen und die externe Profilprüfung. Der [Standardsplan](standards-plan.md) und die [Roadmap](roadmap.md) führen die offenen Schritte.
