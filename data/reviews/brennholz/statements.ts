// SPDX-License-Identifier: Apache-2.0
// Proposed SGB II heating-fuel paths and explicitly open cross-book routes.
import type { ReleaseFiles } from "@mappingthelaw/core";

type Relation = ReleaseFiles["relations"][number];
type Proposal = Omit<Relation, "id"> & { origin: "authored" };

export const fuel = "CONCEPT_SGB2_KD_ONETIME_HEATING";
export const delivery = "CONCEPT_SGB2_BRENNSTOFFLIEFERUNG";
export const storage = "CONCEPT_BRENNSTOFF_EINLAGERUNG";
export const carrying = "CONCEPT_HEIZUNG_PERSOENLICHE_HILFE";
export const hardship = "CONCEPT_SGB2_MEHRBEDARF_HAERTEFALL";
const household = "CONCEPT_HEIZUNG_HAUSHALTS_ODER_PFLEGEHILFE";
const participation = "CONCEPT_ASSISTENZ_ALLTAG_TEILHABE";
const oldApplication = "CONCEPT_SGB2_ANTRAG_EINMONATIG_HEIZKOSTEN";
const oldAssetCheck = "CONCEPT_SGB2_VERMOEGENSPRUEFUNG_EINMONATIG";

export const date = "2026-12-02";
const historical = { mode: "bounded", from: "2023-01-01", until: "2023-12-31" };

export const conceptChanges = [
  {
    id: fuel,
    label: "Brennholz und andere Heizmittel (Bevorratung)",
    definition: "Tatsächliche und angemessene Aufwendungen für aktuell benötigte Heizmittel wie Brennholz, Heizöl oder Pellets. Bei einer einmaligen Beschaffung ist grundsätzlich der Monat der Fälligkeit maßgeblich.",
  },
  {
    id: oldApplication,
    label: "Historischer Antrag auf einmonatiges Bürgergeld wegen Heizkosten (2023)",
    definition: "Befristete Rückwirkung für bestimmte Anträge wegen fälliger Heizkosten aus einer Jahresabrechnung oder Heizmittelbevorratung. Die Sonderregel erfasste Anträge, die bis zum 31. Dezember 2023 gestellt wurden.",
  },
];

export const newConcepts = [
  {
    id: delivery, label: "Anlieferung von Brennholz",
    definition: "Einmalige Lieferkosten beim Kauf von Brennholz. Zu prüfen sind der unmittelbare Beschaffungsbezug, die Notwendigkeit und Höhe der tatsächlichen Kosten. Örtliche Richtlinien geben Hinweise zur Prüfung.",
  },
  {
    id: storage, label: "Einmaliges Einlagern oder Stapeln von Brennholz",
    definition: "Einmalige Hilfe beim Einlagern nach der Anlieferung. Bei getrennt berechneter Arbeit bleibt die Einordnung im Einzelfall offen. Einen Anhaltspunkt können örtliche Richtlinien geben.",
  },
  {
    id: carrying, label: "Wiederkehrende Hilfe beim Holztragen",
    definition: "Persönliche Hilfe, um den Ofen bei einer gesundheitlichen Einschränkung im Alltag nutzen zu können. Umfang der Hilfe, mögliche anderweitige Deckung und die Kosten sind einzeln zu klären.",
  },
  {
    id: hardship, label: "Härtefall-Mehrbedarf nach § 21 Abs. 6 SGB II",
    definition: "Unabweisbarer besonderer Bedarf im Einzelfall. Zu prüfen sind unter anderem Leistungen Dritter und zumutbare Einsparmöglichkeiten. Bei einem einmaligen Bedarf muss zusätzlich ein Darlehen nach § 24 Abs. 1 ausnahmsweise unzumutbar oder wegen der Art des Bedarfs unmöglich sein.",
  },
  {
    id: household, label: "Haushalts- oder Pflegehilfe für das Heizen",
    definition: "Prüfhinweis auf mögliche Unterstützung bei der Haushaltsführung durch Krankenkasse, Pflegekasse oder Sozialamt. Voraussetzungen und Umfang hängen vom jeweiligen Leistungstatbestand ab.",
  },
  {
    id: participation, label: "Assistenz zur sozialen Teilhabe im Alltag",
    definition: "Eigenständiger Prüfweg bei einem Teilhabebedarf. Ob Unterstützung im Haushalt zu einer Assistenzleistung gehört, hängt vom festgestellten Bedarf und den Voraussetzungen des SGB IX ab.",
  },
].map(row => ({ ...row, validity: null }));

function norm(key: string, fundstelle: string, title: string, book: number, section: string, checked: boolean) {
  const law = book === 9 ? "sgb_9_2018" : `sgb_${book}`;
  return {
    key, fundstelle, title, url: `https://www.gesetze-im-internet.de/${law}/__${section}.html`,
    quellenstand: checked ? date : null, eli: "unresolved",
  };
}

const referralNorms = [
  norm("sgb5_38", "§ 38 SGB V", "Haushaltshilfe", 5, "38", false),
  norm("sgb9_78", "§ 78 SGB IX", "Assistenzleistungen", 9, "78", false),
  norm("sgb9_113", "§ 113 Abs. 2 Nr. 2 SGB IX", "Leistungen zur Sozialen Teilhabe", 9, "113", false),
  norm("sgb11_14", "§ 14 SGB XI", "Begriff der Pflegebedürftigkeit", 11, "14", false),
  norm("sgb11_36", "§ 36 SGB XI", "Pflegesachleistung", 11, "36", false),
  norm("sgb11_45b", "§ 45b SGB XI", "Entlastungsbetrag", 11, "45b", false),
  norm("sgb12_61", "§ 61 SGB XII", "Leistungsberechtigte der Hilfe zur Pflege", 12, "61", false),
  norm("sgb12_64b", "§ 64b SGB XII", "Häusliche Pflegehilfe", 12, "64b", false),
  norm("sgb12_70", "§ 70 SGB XII", "Hilfe zur Weiterführung des Haushalts", 12, "70", false),
];

export const newNorms = [
  norm("sgb2_21_6", "§ 21 Abs. 6 SGB II", "Unabweisbarer besonderer Bedarf", 2, "21", true),
  norm("sgb2_37_2s3s4", "§ 37 Abs. 2 Satz 3 und 4 SGB II", "Befristete Rückwirkung bei Heizkostenanträgen", 2, "37", true),
  ...referralNorms,
];

const sgb2norm = (fundstelle: string, section: string): Relation["evidence"][number] => ({
  kind: "authored", fundstelle, url: `https://www.gesetze-im-internet.de/sgb_2/__${section}.html`, quellenstand: date,
});
const heatRule = sgb2norm("§ 22 Abs. 1 Satz 1 SGB II", "22");
const hardshipRule = sgb2norm("§ 21 Abs. 6 SGB II", "21");
const historicalRule = sgb2norm("§ 37 Abs. 2 Satz 3 und 4 SGB II", "37");

function proposed(s: string, p: string, o: string, evidence: Relation["evidence"] = [],
  applicability = { mode: "unspecified" }): Proposal {
  return { s: `concept:${s}`, p, o, origin: "authored", applicability, evidence, evidenceStatus: "ausstehend" };
}

const concept = (id: string) => `concept:${id}`;
export const proposals = [
  proposed(fuel, "governed_by", "norm:sgb2_22_1s1", [heatRule]),
  proposed(fuel, "part_of", concept("KDU_001"), [heatRule]),
  proposed(delivery, "related_to", concept(fuel), [heatRule]),
  proposed(storage, "related_to", concept(delivery)),
  proposed(storage, "related_to", concept(carrying)),
  proposed(carrying, "related_to", concept(hardship), [hardshipRule]),
  proposed(carrying, "related_to", concept(household)),
  proposed(carrying, "related_to", concept(participation)),
  proposed(hardship, "governed_by", "norm:sgb2_21_6", [hardshipRule]),
  proposed(household, "related_to", concept("CONCEPT_VORRANGIGE_LEISTUNGEN")),
  ...referralNorms.map(n => proposed(n.key.startsWith("sgb9_") ? participation : household, "governed_by", `norm:${n.key}`, [{
    kind: "concept_norm", fundstelle: n.fundstelle, url: n.url, quellenstand: null,
  }])),
  proposed(oldApplication, "governed_by", "norm:sgb2_37_2s3s4", [historicalRule], historical),
  proposed(oldApplication, "related_to", concept(oldAssetCheck), [historicalRule], historical),
];

// The reverse requires edge overstates the historic link. The triggers edge
// would turn a former filing option into an automatic consequence.
export const replace = [
  { s: oldApplication, p: "related_to", o: oldAssetCheck },
  { s: oldAssetCheck, p: "requires", o: oldApplication },
  { s: "CONCEPT_SGB2_KD_UTILITY_DEFICIT", p: "triggers", o: oldApplication },
];
