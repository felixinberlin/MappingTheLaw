// SPDX-License-Identifier: Apache-2.0
// Extended synthetic graph package combining Mitwirkung (§§ 60–67 SGB I) with
// connected SGB II, SGG, and GrusiGV nodes so standards (ELI, LegalDocML, NeuRIS,
// PROV-O, SHACL, SPARQL, Cypher, SKOS, SSSOM, CPSV-AP, CCCEV, DCAT-AP.de) can be
// walked end-to-end without touching Release 0.1.0.

import { releaseRelationId, type ReleaseFiles } from "@mappingthelaw/core";

export const WALKTHROUGH_RELATION_KEYS = [
  "mitwirkung_angabe_requires",
  "mitwirkung_unterkunft_requires",
  "versagung_triggers",
  "kooperationsplan_requires",
  "absetzung_selbstaendig_evidence",
  "grenzen_exception",
  "meldepflicht_meldeversaumnis_triggers",
  "pflichtverletzung_versagung_related",
  "einstweilig_versagung_related",
  "unterkunft_einstweilig_broader",
  "versagung_unterkunft_stale",
  "einkommen_kooperationsplan_requires",
  "norm_sgb2_59",
  "norm_sgb2_22",
] as const;

export type WalkthroughRelationKey = (typeof WALKTHROUGH_RELATION_KEYS)[number];

export interface WalkthroughModel {
  readonly release: ReleaseFiles;
  readonly relationIds: Readonly<Record<WalkthroughRelationKey, string>>;
  /** Older revision of `versagung_unterkunft_stale` whose digest became stale after revision. */
  readonly stalePriorRelation: ReleaseFiles["relations"][number];
}

function makeRelation(
  input: Omit<ReleaseFiles["relations"][number], "id">,
): ReleaseFiles["relations"][number] {
  return {
    id: releaseRelationId(input.s, input.p, input.o),
    ...input,
  };
}

/** Builds the extended synthetic ReleaseFiles model (valid against schemas/shacl/release.shapes.ttl). */
export function buildWalkthroughModel(): WalkthroughModel {
  const manifest: ReleaseFiles["manifest"] = {
    release: "0.0.0-synthetic-walkthrough",
    knownAt: "2026-12-01",
    domain: "sozialrecht-sgb-walkthrough",
    rights: "cleared",
  };

  const concepts: ReleaseFiles["concepts"] = [
    {
      id: "MITWIRKUNGSPFLICHT",
      label: "Mitwirkungspflicht im Sozialleistungsverfahren",
      definition: "Allgemeine Obliegenheit von Leistungsberechtigten zur Aufklärung des Sachverhalts beizutragen (§§ 60 ff. SGB I).",
    },
    {
      id: "ANGABE_TATSACHEN",
      label: "Angabe leistungserheblicher Tatsachen",
      definition: "Pflicht zur vollständigen Angabe leistungsrelevanter Tatsachen und Änderungen gegenüber dem Leistungsträger.",
    },
    {
      id: "GRENZEN_MITWIRKUNG",
      label: "Grenzen der Mitwirkung und Unzumutbarkeit",
      definition: "Schranken der Mitwirkung bei Unverhältnismäßigkeit, Unzumutbarkeit oder einfacherer behördlicher Beschaffung (§ 65 SGB I).",
    },
    {
      id: "VERSAGUNG_ENTZIEHUNG",
      label: "Versagung oder Entziehung der Leistung wegen fehlender Mitwirkung",
      definition: "Ermessensentscheidung nach § 66 SGB I nach vorherigem schriftlichem Hinweis und Fristsetzung.",
    },
    {
      id: "MELDEPFLICHT_SGB2",
      label: "Allgemeine Meldepflicht im SGB II",
      definition: "Pflicht zur Meldung bei der Agentur für Arbeit oder dem Jobcenter nach § 59 SGB II i. V. m. § 309 SGB III.",
    },
    {
      id: "MELDEVERSAEUMNIS",
      label: "Meldeversäumnis nach § 32 SGB II",
      definition: "Sanktionierbares Nichterscheinen zu einem Meldetermin ohne wichtigen Grund.",
    },
    {
      id: "PFLICHTVERLETZUNG_MINDERUNG",
      label: "Leistungsminderung bei Pflichtverletzung",
      definition: "Minderung des Regelbedarfs nach §§ 31 ff. SGB II unter Wahrung der Bedarfe für Unterkunft und Heizung.",
    },
    {
      id: "KOOPERATIONSPLAN_VERPFLICHTUNG",
      label: "Kooperationsplan und Aufforderung mit Rechtsfolgenbelehrung",
      definition: "Verbindliche Aufforderung zu Eigenbemühungen im Rahmen von § 15a SGB II.",
    },
    {
      id: "UNTERKUNFT_HEIZUNG",
      label: "Bedarfe für Unterkunft und Heizung",
      definition: "Anerkennung angemessener Aufwendungen für Unterkunft und Heizung nach § 22 SGB II.",
    },
    {
      id: "EINKOMMENSABSETZUNG",
      label: "Absetzbeträge vom Erwerbseinkommen",
      definition: "Bereinigung des Einkommens um Steuern, Beiträge und Freibeträge nach § 11b SGB II.",
    },
    {
      id: "SELBSTAENDIGEN_EINKOMMEN",
      label: "Berechnung des Einkommens Selbständiger",
      definition: "Ermittlung des Einkommens aus selbständiger Arbeit nach § 3 GrusiGV im Bewilligungszeitraum.",
    },
    {
      id: "EINSTWEILIGE_ANORDNUNG",
      label: "Einstweiliger Rechtsschutz im Sozialgerichtsverfahren",
      definition: "Antrag auf Regelungsanordnung nach § 86b Abs. 2 SGG bei eiligem Leistungsbedarf.",
    },
  ];

  const norms: ReleaseFiles["norms"] = [
    {
      key: "sgb1_60",
      fundstelle: "§ 60 Abs. 1 SGB I",
      url: "https://www.gesetze-im-internet.de/sgb_1/__60.html",
      quellenstand: "2026-11-29",
    },
    {
      key: "sgb1_65",
      fundstelle: "§ 65 Abs. 1 SGB I",
      url: "https://www.gesetze-im-internet.de/sgb_1/__65.html",
      quellenstand: "2026-11-29",
    },
    {
      key: "sgb1_66",
      fundstelle: "§ 66 Abs. 1 SGB I",
      url: "https://www.gesetze-im-internet.de/sgb_1/__66.html",
      quellenstand: "2026-11-29",
    },
    {
      key: "sgb2_11b",
      fundstelle: "§ 11b Abs. 3 SGB II",
      url: "https://www.gesetze-im-internet.de/sgb_2/__11b.html",
      quellenstand: "2026-11-29",
    },
    {
      key: "sgb2_15a",
      fundstelle: "§ 15a SGB II",
      url: "https://www.gesetze-im-internet.de/sgb_2/__15a.html",
      quellenstand: "2026-11-29",
    },
    {
      key: "sgb2_22",
      fundstelle: "§ 22 Abs. 1 SGB II",
      url: "https://www.gesetze-im-internet.de/sgb_2/__22.html",
      quellenstand: "2026-11-29",
    },
    {
      key: "sgb2_31",
      fundstelle: "§ 31 Abs. 1 SGB II",
      url: "https://www.gesetze-im-internet.de/sgb_2/__31.html",
      quellenstand: "2026-11-29",
    },
    {
      key: "sgb2_59",
      fundstelle: "§ 59 SGB II",
      url: "https://www.gesetze-im-internet.de/sgb_2/__59.html",
      quellenstand: "2026-11-29",
    },
    {
      key: "sgg_86b",
      fundstelle: "§ 86b Abs. 2 SGG",
      url: "https://www.gesetze-im-internet.de/sgg/__86b.html",
      quellenstand: "2026-11-29",
    },
    {
      key: "grusigv_3",
      fundstelle: "§ 3 Abs. 2, 3, 4, 7 GrusiGV",
      url: "https://www.gesetze-im-internet.de/algiiv_2008/__3.html",
      quellenstand: "2026-11-29",
    },
  ];

  const keyed: Record<WalkthroughRelationKey, ReleaseFiles["relations"][number]> = {
    // 5 confirmed (fachlich_bestaetigt)
    mitwirkung_angabe_requires: makeRelation({
      s: "concept:MITWIRKUNGSPFLICHT",
      p: "requires",
      o: "concept:ANGABE_TATSACHEN",
      applicability: { mode: "open_ended", from: "2024-01-01" },
      evidenceStatus: "geprueft",
      curation: { by: "maintainer" },
      evidence: [
        {
          kind: "authored",
          fundstelle: "§ 60 Abs. 1 SGB I",
          url: "https://www.gesetze-im-internet.de/sgb_1/__60.html",
          quellenstand: "2026-11-29",
        },
      ],
    }),
    mitwirkung_unterkunft_requires: makeRelation({
      s: "concept:UNTERKUNFT_HEIZUNG",
      p: "requires",
      o: "concept:ANGABE_TATSACHEN",
      applicability: { mode: "open_ended", from: "2023-01-01" },
      evidenceStatus: "geprueft",
      curation: { by: "maintainer" },
      evidence: [
        {
          kind: "authored",
          fundstelle: "§ 22 Abs. 1 SGB II",
          url: "https://www.gesetze-im-internet.de/sgb_2/__22.html",
          quellenstand: "2026-11-29",
        },
        {
          kind: "concept_norm",
          fundstelle: "§ 60 Abs. 1 SGB I",
          url: "https://www.gesetze-im-internet.de/sgb_1/__60.html",
          quellenstand: "2026-11-29",
        },
      ],
    }),
    versagung_triggers: makeRelation({
      s: "concept:MITWIRKUNGSPFLICHT",
      p: "triggers",
      o: "concept:VERSAGUNG_ENTZIEHUNG",
      applicability: { mode: "atemporal" },
      evidenceStatus: "geprueft",
      curation: { by: "maintainer" },
      evidence: [
        {
          kind: "authored",
          fundstelle: "§ 66 Abs. 1 SGB I",
          url: "https://www.gesetze-im-internet.de/sgb_1/__66.html",
          quellenstand: "2026-11-29",
        },
      ],
    }),
    kooperationsplan_requires: makeRelation({
      s: "concept:KOOPERATIONSPLAN_VERPFLICHTUNG",
      p: "requires",
      o: "concept:MITWIRKUNGSPFLICHT",
      applicability: { mode: "bounded", from: "2023-07-01", until: "2027-12-31" },
      evidenceStatus: "geprueft",
      curation: { by: "maintainer" },
      evidence: [
        {
          kind: "authored",
          fundstelle: "§ 15a SGB II",
          url: "https://www.gesetze-im-internet.de/sgb_2/__15a.html",
          quellenstand: "2026-11-29",
        },
      ],
    }),
    absetzung_selbstaendig_evidence: makeRelation({
      s: "concept:SELBSTAENDIGEN_EINKOMMEN",
      p: "evidence_for",
      o: "concept:EINKOMMENSABSETZUNG",
      applicability: { mode: "atemporal" },
      evidenceStatus: "geprueft",
      curation: { by: "maintainer" },
      evidence: [
        {
          kind: "authored",
          fundstelle: "§ 3 Abs. 2, 3, 4, 7 GrusiGV",
          url: "https://www.gesetze-im-internet.de/algiiv_2008/__3.html",
          quellenstand: "2026-11-29",
        },
        {
          kind: "concept_norm",
          fundstelle: "§ 11b Abs. 3 SGB II",
          url: "https://www.gesetze-im-internet.de/sgb_2/__11b.html",
          quellenstand: "2026-11-29",
        },
      ],
    }),

    // 2 disputed (strittig)
    grenzen_exception: makeRelation({
      s: "concept:GRENZEN_MITWIRKUNG",
      p: "exception_to",
      o: "concept:ANGABE_TATSACHEN",
      applicability: { mode: "atemporal" },
      evidenceStatus: "geprueft",
      curation: { by: "maintainer" },
      evidence: [
        {
          kind: "authored",
          fundstelle: "§ 65 Abs. 1 SGB I",
          url: "https://www.gesetze-im-internet.de/sgb_1/__65.html",
          quellenstand: "2026-11-29",
        },
      ],
    }),
    meldepflicht_meldeversaumnis_triggers: makeRelation({
      s: "concept:MELDEPFLICHT_SGB2",
      p: "triggers",
      o: "concept:MELDEVERSAEUMNIS",
      applicability: { mode: "open_ended", from: "2023-01-01" },
      evidenceStatus: "geprueft",
      curation: { by: "maintainer" },
      evidence: [
        {
          kind: "authored",
          fundstelle: "§ 59 SGB II",
          url: "https://www.gesetze-im-internet.de/sgb_2/__59.html",
          quellenstand: "2026-11-29",
        },
      ],
    }),

    // 1 correction proposed (korrektur_vorgeschlagen)
    pflichtverletzung_versagung_related: makeRelation({
      s: "concept:PFLICHTVERLETZUNG_MINDERUNG",
      p: "related_to",
      o: "concept:VERSAGUNG_ENTZIEHUNG",
      applicability: { mode: "unspecified" },
      evidenceStatus: "ausstehend",
      evidence: [
        {
          kind: "model_cited",
          fundstelle: "§ 31 Abs. 1 SGB II",
          url: "https://www.gesetze-im-internet.de/sgb_2/__31.html",
          quellenstand: "2026-11-29",
        },
      ],
    }),

    // 1 rejected (fachlich_abgelehnt)
    einstweilig_versagung_related: makeRelation({
      s: "concept:EINSTWEILIGE_ANORDNUNG",
      p: "broader_than",
      o: "concept:VERSAGUNG_ENTZIEHUNG",
      applicability: { mode: "unspecified" },
      evidenceStatus: "ausstehend",
      evidence: [
        {
          kind: "model_cited",
          fundstelle: "§ 86b Abs. 2 SGG",
          url: "https://www.gesetze-im-internet.de/sgg/__86b.html",
          quellenstand: "2026-11-29",
        },
      ],
    }),

    // 3 open (solo vote, 0 votes with model disagreement, and stale votes after revision)
    unterkunft_einstweilig_broader: makeRelation({
      s: "concept:EINSTWEILIGE_ANORDNUNG",
      p: "triggers",
      o: "concept:UNTERKUNFT_HEIZUNG",
      applicability: { mode: "open_ended", from: "2024-01-01" },
      evidenceStatus: "ausstehend",
      evidence: [
        {
          kind: "model_cited",
          fundstelle: "§ 86b Abs. 2 SGG",
          url: "https://www.gesetze-im-internet.de/sgg/__86b.html",
          quellenstand: "2026-11-29",
        },
      ],
    }),
    versagung_unterkunft_stale: makeRelation({
      s: "concept:VERSAGUNG_ENTZIEHUNG",
      p: "exception_to",
      o: "concept:UNTERKUNFT_HEIZUNG",
      applicability: { mode: "open_ended", from: "2025-01-01" },
      evidenceStatus: "geprueft",
      curation: { by: "maintainer" },
      evidence: [
        {
          kind: "authored",
          fundstelle: "§ 66 Abs. 1 SGB I",
          url: "https://www.gesetze-im-internet.de/sgb_1/__66.html",
          quellenstand: "2026-11-29",
        },
        {
          kind: "authored",
          fundstelle: "§ 22 Abs. 1 SGB II",
          url: "https://www.gesetze-im-internet.de/sgb_2/__22.html",
          quellenstand: "2026-11-29",
        },
      ],
    }),
    einkommen_kooperationsplan_requires: makeRelation({
      s: "concept:EINKOMMENSABSETZUNG",
      p: "requires",
      o: "concept:KOOPERATIONSPLAN_VERPFLICHTUNG",
      applicability: { mode: "unspecified" },
      evidenceStatus: "ausstehend",
      evidence: [
        {
          kind: "model_cited",
          fundstelle: "§ 11b Abs. 3 SGB II",
          url: "https://www.gesetze-im-internet.de/sgb_2/__11b.html",
          quellenstand: "2026-11-29",
        },
      ],
    }),

    // 2 governed_by concept -> norm links (intentionally left without votes)
    norm_sgb2_59: makeRelation({
      s: "concept:MELDEPFLICHT_SGB2",
      p: "governed_by",
      o: "norm:sgb2_59",
      applicability: { mode: "atemporal" },
      evidenceStatus: "ausstehend",
      evidence: [
        {
          kind: "concept_norm",
          fundstelle: "§ 59 SGB II",
          url: "https://www.gesetze-im-internet.de/sgb_2/__59.html",
          quellenstand: "2026-11-29",
        },
      ],
    }),
    norm_sgb2_22: makeRelation({
      s: "concept:UNTERKUNFT_HEIZUNG",
      p: "governed_by",
      o: "norm:sgb2_22",
      applicability: { mode: "atemporal" },
      evidenceStatus: "ausstehend",
      evidence: [
        {
          kind: "concept_norm",
          fundstelle: "§ 22 Abs. 1 SGB II",
          url: "https://www.gesetze-im-internet.de/sgb_2/__22.html",
          quellenstand: "2026-11-29",
        },
      ],
    }),
  };

  // Earlier revision of versagung_unterkunft_stale before applicability became open_ended (changes digest).
  const stalePriorRelation = makeRelation({
    s: "concept:VERSAGUNG_ENTZIEHUNG",
    p: "exception_to",
    o: "concept:UNTERKUNFT_HEIZUNG",
    applicability: { mode: "unspecified" },
    evidenceStatus: "ausstehend",
    evidence: [
      {
        kind: "model_cited",
        fundstelle: "§ 66 Abs. 1 SGB I",
        url: "https://www.gesetze-im-internet.de/sgb_1/__66.html",
        quellenstand: "2026-11-29",
      },
    ],
  });

  const relations = WALKTHROUGH_RELATION_KEYS.map((key) => keyed[key]);
  const modelAssessments: ReleaseFiles["modelAssessments"] = [
    { relationId: keyed.mitwirkung_angabe_requires.id, asked: 4, answered: 4, agree: 4, carried: 0, reject: 0, counterProposal: 0, score: 1 },
    { relationId: keyed.mitwirkung_unterkunft_requires.id, asked: 4, answered: 4, agree: 3, carried: 1, reject: 0, counterProposal: 0, score: 0.85 },
    { relationId: keyed.versagung_triggers.id, asked: 4, answered: 4, agree: 4, carried: 0, reject: 0, counterProposal: 0, score: 1 },
    { relationId: keyed.kooperationsplan_requires.id, asked: 4, answered: 4, agree: 2, carried: 0, reject: 1, counterProposal: 1, score: 0.5 },
    { relationId: keyed.absetzung_selbstaendig_evidence.id, asked: 4, answered: 4, agree: 4, carried: 0, reject: 0, counterProposal: 0, score: 1 },
    { relationId: keyed.grenzen_exception.id, asked: 4, answered: 4, agree: 3, carried: 0, reject: 1, counterProposal: 0, score: 0.75 },
    { relationId: keyed.meldepflicht_meldeversaumnis_triggers.id, asked: 4, answered: 4, agree: 3, carried: 0, reject: 0, counterProposal: 1, score: 0.75 },
    { relationId: keyed.pflichtverletzung_versagung_related.id, asked: 4, answered: 4, agree: 2, carried: 0, reject: 1, counterProposal: 1, score: 0.45 },
    { relationId: keyed.einstweilig_versagung_related.id, asked: 4, answered: 4, agree: 3, carried: 0, reject: 1, counterProposal: 0, score: 0.6 },
    { relationId: keyed.unterkunft_einstweilig_broader.id, asked: 4, answered: 4, agree: 2, carried: 0, reject: 2, counterProposal: 0, score: 0.5 },
    { relationId: keyed.versagung_unterkunft_stale.id, asked: 4, answered: 4, agree: 3, carried: 0, reject: 1, counterProposal: 0, score: 0.7 },
    { relationId: keyed.einkommen_kooperationsplan_requires.id, asked: 4, answered: 4, agree: 2, carried: 0, reject: 1, counterProposal: 1, score: 0.4 },
    { relationId: keyed.norm_sgb2_59.id, asked: 4, answered: 4, agree: 4, carried: 0, reject: 0, counterProposal: 0, score: 1 },
    { relationId: keyed.norm_sgb2_22.id, asked: 4, answered: 4, agree: 4, carried: 0, reject: 0, counterProposal: 0, score: 1 },
  ];

  const relationIds = Object.fromEntries(
    WALKTHROUGH_RELATION_KEYS.map((key) => [key, keyed[key].id]),
  ) as Record<WalkthroughRelationKey, string>;

  return {
    release: { manifest, concepts, norms, relations, modelAssessments },
    relationIds,
    stalePriorRelation,
  };
}
