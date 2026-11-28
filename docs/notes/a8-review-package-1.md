# Vorschlag für Prüfpaket „Mitwirkung 1“

Interner Arbeitsentwurf für E8. Für die öffentliche Fassung sind die ausgewählten Felder und die Belege zuerst zu prüfen.

Datenstand 2026-11-23. Quellrevision 6a38b82427c52fec512647b202b95673597425df. Grundlage sind 43 Kanten im Mitwirkungsausschnitt. Berücksichtigt werden Begriffspaare und Normzuordnungen zu §§ 60–67 einschließlich § 65a SGB I.

Die 3 Kanten mit Modellabweichung oder Disput-Marker stehen zuerst. Unter gleicher Priorität entscheidet der Mittelwert des gewichteten PageRank der beiden Enden im gesamten Graphen mit 668 Kanten. Grundlage sind die vorhandenen Kantengewichte. Bei Gleichstand entscheidet die ID. Die Reihenfolge ist eine Arbeitshilfe für die Prüfung.

Modellspalten zeigen Antworten von gefragten Modellen. Direkte und über eine Nachbarfrage übernommene Zustimmung stehen einzeln. Alle aufgeführten Kanten warten auf fachliche Prüfung.

| Rang | Relation | Subjekt | Typ | Objekt | Antworten | Direkt | Übernommen | Nein | Alternativ | Warum hier |
| ---: | --- | --- | --- | --- | ---: | ---: | ---: | ---: | ---: | --- |
| 1 | `CONCEPT_MITWIRKUNGSAUFFORDERUNG_HINWEIS\|related_to\|decision.versagung__ROW_270` | `concept:procedure.mitwirkung.request__ROW_263` | `related_to` | `concept:decision.versagung__ROW_270` | 8/9 | 7 | 0 | 1 | 0 | Modellabweichung, Vernetzung 0.005581 |
| 2 | `CONCEPT_MITWIRKUNGSPFLICHT\|related_to\|CONCEPT_MITWIRKUNGSPFLICHTEN` | `concept:CONCEPT_MITWIRKUNGSPFLICHT` | `related_to` | `concept:CONCEPT_MITWIRKUNGSPFLICHTEN` | 9/9 | 5 | 0 | 0 | 4 | Modellabweichung, Vernetzung 0.005117 |
| 3 | `DEC_REFUSAL_SGBI_66\|related_to\|decision.versagung__ROW_270` | `concept:DEC_REFUSAL_SGBI_66` | `related_to` | `concept:decision.versagung__ROW_270` | 9/9 | 5 | 0 | 0 | 4 | Modellabweichung, Vernetzung 0.004695 |
| 4 | `ADM_ACT_DUTY_COOP_SGBI_60\|related_to\|CONCEPT_MITWIRKUNGSPFLICHT` | `concept:procedure.mitwirkung.request__ROW_263` | `related_to` | `concept:CONCEPT_MITWIRKUNGSPFLICHT` | 8/9 | 8 | 0 | 0 | 0 | Vernetzung 0.006611 |
| 5 | `ledger:810fe4d5d6014c75660835204acf73008c3eba0472f6879b328728ef80f7b4d7` | `concept:procedure.mitwirkung.request__ROW_263` | `requires` | `concept:CONCEPT_MITWIRKUNGSPFLICHT` | 5/9 | 5 | 0 | 0 | 0 | Vernetzung 0.006611 |
| 6 | `ledger:189024cd87d9d16000595463d6f48b457bc9af43f074abb5ca68c1c5e14b60f6` | `concept:CONCEPT_ANLAGE_EK` | `related_to` | `concept:CONCEPT_MITWIRKUNGSPFLICHT` | 3/9 | 3 | 0 | 0 | 0 | Vernetzung 0.006456 |
| 7 | `ledger:4214a84bb413a8a9e5e0ca426e6fed126ee2476ff8dce91d04adff170745aeb1` | `concept:CONCEPT_MITWIRKUNGSPFLICHT` | `governed_by` | `norm:sgb1_60` | 3/9 | 3 | 0 | 0 | 0 | Vernetzung 0.005909 |
| 8 | `ledger:93d44bb57b8ad944027876b7717292fcbf05aa53061f8376823a20a83a3d19d2` | `concept:CONCEPT_MITWIRKUNGSPFLICHT` | `governed_by` | `norm:sgb1_65` | 3/9 | 3 | 0 | 0 | 0 | Vernetzung 0.005835 |
| 9 | `CONCEPT_MITWIRKUNGSPFLICHT\|related_to\|DEC_REFUSAL_SGBI_66` | `concept:CONCEPT_MITWIRKUNGSPFLICHT` | `related_to` | `concept:DEC_REFUSAL_SGBI_66` | 8/9 | 8 | 0 | 0 | 0 | Vernetzung 0.005726 |
| 10 | `ledger:20f6b77b2d81d777e5b7c10bb6d8289a26791f96f195a6c3c12bf8270b56a6a7` | `concept:ANLAGE_KDU` | `governed_by` | `norm:sgb1_60` | 3/9 | 3 | 0 | 0 | 0 | Vernetzung 0.005631 |
| 11 | `decision.versagung__ROW_270\|related_to\|procedure.mitwirkung.request__ROW_263` | `concept:decision.versagung__ROW_270` | `requires` | `concept:procedure.mitwirkung.request__ROW_263` | 9/9 | 2 | 7 | 0 | 0 | Vernetzung 0.005581 |
| 12 | `ledger:65f25080e4894ab98cfbcbc0bdb7939c0b893a6a95c1e84adbfbb8268b66637d` | `concept:CONCEPT_MITWIRKUNGSPFLICHT` | `broader_than` | `concept:CONCEPT_MITWIRKUNGSPFLICHTEN` | 1/9 | 1 | 0 | 0 | 0 | Vernetzung 0.005117 |
| 13 | `ledger:be1727e007e009c2d77990e298c4f3adbf02dbcfe9818d89b7dc2d199848f0f7` | `concept:CONCEPT_ANLAGE_EK` | `governed_by` | `norm:sgb1_60` | 3/9 | 3 | 0 | 0 | 0 | Vernetzung 0.004963 |
| 14 | `ADM_ACT_DUTY_COOP_SGBI_60\|related_to\|DEC_REFUSAL_SGBI_66` | `concept:procedure.mitwirkung.request__ROW_263` | `related_to` | `concept:DEC_REFUSAL_SGBI_66` | 7/9 | 7 | 0 | 0 | 0 | Vernetzung 0.004935 |
| 15 | `DEC_REFUSAL_SGBI_66\|related_to\|procedure.mitwirkung.request__ROW_263` | `concept:DEC_REFUSAL_SGBI_66` | `requires` | `concept:procedure.mitwirkung.request__ROW_263` | 9/9 | 2 | 7 | 0 | 0 | Vernetzung 0.004935 |

Vor der Freigabe für jede Kante die eigene Fundstelle und den Quellenstand, die Zeitangaben und die Freigabe der sichtbaren Felder prüfen.
