# Release 0.3.0: ELI-Marker zum Graphen 0.2.0

[Release 0.3.0](../../releases/0.3.0/) übernimmt den Graphen von 0.2.0 unverändert und ergänzt [`eli-markers.json`](../../releases/0.3.0/eli-markers.json) nach [`schemas/eli-markers.schema.json`](../../../schemas/eli-markers.schema.json). Grundlage ist die Entscheidung [E27](../../../docs/roadmap.md#offene-entscheidungen) vom 11. Dezember 2026.

| Merkmal | 0.2.0 | 0.3.0 |
| --- | ---: | ---: |
| Begriffe, Normen, Verbindungen | 268, 244, 666 | unverändert |
| Normen mit amtlicher RIS-Fundstelle (Fassung und Element) | 0 | 137 |
| davon genau Paragraph / genau Absatz / umfassendes Element | – | 48 / 35 / 54 |
| davon Zitat im Element gefunden | – | 137 |
| `eli` in `norms.json` | `unresolved` | `unresolved` |

Ein Marker nennt, wo eine Norm in einer amtlichen RIS-Datei steht, und ob ihr Zitat in genau diesem Element vorkommt. Er ist eine Adresse mit Prüfung, keine Fachprüfung. Wie eine ELI für eine einzelne Vorschrift geschrieben wird, ist noch nicht festgelegt; deshalb bleibt `eli` in `norms.json` offen.

## Quellen

Vier Regelungstexte aus dem Legislation-Snapshot von NeuRIS (`GET https://testphase.rechtsinformationen.bund.de/v1/bulk-zip-links`, Snapshot vom 10.12.2026, 22:10 UTC). Für die übrigen 107 Normen bietet RIS die Gesetze dort nicht in aktueller Fassung an (unter anderem SGB I, SGB III, SGB X).

| Gesetz | Pfad im Snapshot | SHA-256 |
| --- | --- | --- |
| SGB II | `eli/bund/bgbl-1/2003/s2955/2026-04-16/2/deu/2026-07-14/regelungstext-1.xml` | `7a9ea928b0160c0293c641f884a8c2dc37b2c982ee7876fa2dcc12360d68375c` |
| SGG | `eli/bund/bgbl-1/1953/s1239/2026-10-22/1/deu/2026-11-09/regelungstext-1.xml` | `da7f049a1611d94d570456b6041fd2f39d4c6f79efdaf22010f608e1a67b4870` |
| SGB XII | `eli/bund/bgbl-1/2003/s3023/2026-07-24/1/deu/2026-07-31/regelungstext-1.xml` | `bde1cb3febee163bf184baffb63884ba2bb62f8792a14d38b095f73004ab60ec` |
| GrusiGV | `eli/bund/bgbl-1/2007/s2942/2026-04-16/1/deu/2026-06-30/regelungstext-1.xml` | `58a1a3fb968edc6d93d80003514f974d193edea38edb1bc850dfa791ccfbf6a1` |

Der Snapshot enthält für SGB II eine zweite Datei derselben Fassung (erzeugt am 01.12.2026) mit gleichem Wortlaut, aber neuen GUIDs. Deshalb speichern die Marker keine GUIDs.

## Lokal nachbauen und prüfen

Die vier Dateien in einen Ordner legen (andere Dateien darin werden ignoriert), dann:

```sh
npm run build:packages
node data/reviews/release-0.3.0/build.mjs --xml-dir <Ordner>
npm run validate
```

Der Builder prüft zuerst die Dateien von 0.2.0 gegen deren Manifest, liest nur die vier Dateien mit den genannten Prüfsummen und bricht ab, wenn ein Zitat nicht im zugeordneten Element steht. Gleiche Dateien ergeben dieselben Bytes. Programme rufen RIS höchstens einmal pro Sekunde ab ([Regel](../../../docs/integrations/eli-legaldocml.md#rechte-und-abruf)).
