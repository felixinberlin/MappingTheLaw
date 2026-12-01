// SPDX-License-Identifier: Apache-2.0
// Realistic synthetic expert ballots for the walkthrough, built exclusively through
// @mappingthelaw/vote-form/draft so every vote obeys schema and core validation rules.

import { releaseToPackage, type ExpertVote, type OrderedExpertVote } from "@mappingthelaw/core";
import type { ProvenanceOrigin, ProvenanceVote } from "@mappingthelaw/prov";
import { draftVote, EMPTY_FORM, type VoteForm } from "@mappingthelaw/vote-form/draft";
import { syntheticPersonas } from "../synthetic-standards/personas.ts";
import type { WalkthroughModel, WalkthroughRelationKey } from "./model.ts";

export type PersonaKey = keyof typeof syntheticPersonas;

export interface SyntheticBallotSpec {
  readonly relationKey: WalkthroughRelationKey;
  readonly persona: PersonaKey;
  readonly choice: Exclude<VoteForm["choice"], "">;
  readonly comment: string;
  readonly fundstelle?: string;
  readonly quellenstand?: string;
  readonly normKey?: string;
  readonly scopeNote?: string;
  readonly alternativePredicate?: string;
  readonly confidence?: VoteForm["confidence"];
  /** When true, builds the ballot against `model.stalePriorRelation` to demonstrate stale digests. */
  readonly againstPriorDigest?: boolean;
}

export interface BuiltWalkthroughVotes {
  readonly orderedVotes: readonly OrderedExpertVote[];
  readonly provVotes: readonly ProvenanceVote[];
  readonly origins: ReadonlyMap<string, ProvenanceOrigin>;
  readonly commentsByVoteId: ReadonlyMap<string, { readonly comment: string; readonly scopeNote?: string; readonly alternativePredicate?: string }>;
}

const BALLOT_SPECS: readonly SyntheticBallotSpec[] = [
  // 1) mitwirkung_angabe_requires -> fachlich_bestaetigt (4 verified agree + 1 guest hint)
  {
    relationKey: "mitwirkung_angabe_requires",
    persona: "advice",
    choice: "zustimmen",
    fundstelle: "§ 60 Abs. 1 Satz 1 Nr. 1 SGB I",
    quellenstand: "2026-11-29",
    normKey: "sgb1_60",
    confidence: "hoch",
    comment: "Die allgemeine Mitwirkungspflicht verlangt ausdrücklich die Angabe aller leistungserheblichen Tatsachen.",
  },
  {
    relationKey: "mitwirkung_angabe_requires",
    persona: "law",
    choice: "zustimmen",
    fundstelle: "§ 60 Abs. 1 Satz 1 Nr. 1, 2 SGB I",
    quellenstand: "2026-11-29",
    normKey: "sgb1_60",
    confidence: "hoch",
    comment: "Wortlaut und Systematik des § 60 SGB I tragen diese Voraussetzung eindeutig.",
  },
  {
    relationKey: "mitwirkung_angabe_requires",
    persona: "research",
    choice: "zustimmen",
    fundstelle: "§ 60 Abs. 1 SGB I",
    quellenstand: "2026-11-29",
    normKey: "sgb1_60",
    confidence: "hoch",
    comment: "Grundtatbestand für Antragstellung und Veränderungsmitteilung.",
  },
  {
    relationKey: "mitwirkung_angabe_requires",
    persona: "administration",
    choice: "zustimmen",
    confidence: "hoch",
    comment: "Entspricht dem gesetzlichen Prüfungsmaßstab im Antragsverfahren.",
  },
  {
    relationKey: "mitwirkung_angabe_requires",
    persona: "guest",
    choice: "zustimmen",
    confidence: "mittel",
    comment: "Praxishinweis: Auch geänderte Einkommensverhältnisse fallen unter diese Pflicht.",
  },

  // 2) mitwirkung_unterkunft_requires -> fachlich_bestaetigt (3 agree + 1 contain/enthalten)
  {
    relationKey: "mitwirkung_unterkunft_requires",
    persona: "advice",
    choice: "zustimmen",
    fundstelle: "§ 22 Abs. 1 Satz 1 SGB II i. V. m. § 60 Abs. 1 SGB I",
    quellenstand: "2026-11-29",
    normKey: "sgb2_22",
    confidence: "hoch",
    comment: "Ohne Angabe zu Miet- und Heizkosten lassen sich konkrete Bedarfe nicht ermitteln.",
  },
  {
    relationKey: "mitwirkung_unterkunft_requires",
    persona: "law",
    choice: "zustimmen",
    fundstelle: "§ 60 Abs. 1 SGB I",
    quellenstand: "2026-11-29",
    normKey: "sgb1_60",
    confidence: "hoch",
    comment: "Erheblich sind jeweils nur die leistungsrelevanten Unterkunftsdaten.",
  },
  {
    relationKey: "mitwirkung_unterkunft_requires",
    persona: "research",
    choice: "zustimmen",
    confidence: "mittel",
    comment: "Verknüpfung zwischen Leistungsnorm (§ 22 SGB II) und allgemeinem Verfahren (§ 60 SGB I) ist tragfähig.",
  },
  {
    relationKey: "mitwirkung_unterkunft_requires",
    persona: "administration",
    choice: "enthalten",
    comment: "Enthaltung: In Sonderfällen liegen Kostendaten bereits aus dem Vorbewilligungszeitraum vor.",
  },

  // 3) versagung_triggers -> fachlich_bestaetigt (3 agree)
  {
    relationKey: "versagung_triggers",
    persona: "administration",
    choice: "zustimmen",
    fundstelle: "§ 66 Abs. 1, 3 SGB I",
    quellenstand: "2026-11-29",
    normKey: "sgb1_66",
    confidence: "hoch",
    comment: "Fehlende Mitwirkung kann eine Versagung auslösen, sofern Fristsetzung und Hinweis erfolgt sind.",
  },
  {
    relationKey: "versagung_triggers",
    persona: "law",
    choice: "zustimmen",
    fundstelle: "§ 66 Abs. 1 SGB I",
    quellenstand: "2026-11-29",
    normKey: "sgb1_66",
    confidence: "hoch",
    comment: "Auslösende Kausalität zwischen fehlender Mitwirkung und Ermessensentscheidung stimmt.",
  },
  {
    relationKey: "versagung_triggers",
    persona: "advice",
    choice: "zustimmen",
    confidence: "mittel",
    comment: "Trifft als Auslöser zu; das Ermessen nach Abs. 1 und der Hinweis nach Abs. 3 bleiben gesondert zu prüfen.",
  },

  // 4) kooperationsplan_requires -> fachlich_bestaetigt (3 agree)
  {
    relationKey: "kooperationsplan_requires",
    persona: "administration",
    choice: "zustimmen",
    fundstelle: "§ 15a Abs. 1 SGB II",
    quellenstand: "2026-11-29",
    normKey: "sgb2_15a",
    confidence: "hoch",
    comment: "Die Aufforderung setzt Mitwirkung im Verfahren voraus.",
  },
  {
    relationKey: "kooperationsplan_requires",
    persona: "research",
    choice: "zustimmen",
    confidence: "mittel",
    comment: "Systematische Anbindung an die Mitwirkungsgrundsätze ist im Geltungszeitraum belegt.",
  },
  {
    relationKey: "kooperationsplan_requires",
    persona: "advice",
    choice: "zustimmen",
    confidence: "mittel",
    comment: "Die Grenzen der Zumutbarkeit bleiben über § 65 SGB I gewahrt.",
  },

  // 5) absetzung_selbstaendig_evidence -> fachlich_bestaetigt (3 agree)
  {
    relationKey: "absetzung_selbstaendig_evidence",
    persona: "research",
    choice: "zustimmen",
    fundstelle: "§ 3 Abs. 2, 3, 4, 7 GrusiGV",
    quellenstand: "2026-11-29",
    normKey: "grusigv_3",
    confidence: "hoch",
    comment: "Die Betriebsausgaben- und Einnahmenberechnung nach § 3 GrusiGV belegt die Höhe absetzbarer Beträge.",
  },
  {
    relationKey: "absetzung_selbstaendig_evidence",
    persona: "law",
    choice: "zustimmen",
    fundstelle: "§ 11b Abs. 3 SGB II",
    quellenstand: "2026-11-29",
    normKey: "sgb2_11b",
    confidence: "hoch",
    comment: "Das bereinigte Einkommen Selbständiger bildet die Grundlage für die Freibeträge.",
  },
  {
    relationKey: "absetzung_selbstaendig_evidence",
    persona: "administration",
    choice: "zustimmen",
    confidence: "hoch",
    comment: "Berechnungsnachweis ist Voraussetzung für die abschließende Einkommensanrechnung.",
  },

  // 6) grenzen_exception -> strittig (2 agree + 1 cited objection/ablehnen)
  {
    relationKey: "grenzen_exception",
    persona: "advice",
    choice: "zustimmen",
    fundstelle: "§ 65 Abs. 1 SGB I",
    quellenstand: "2026-11-29",
    normKey: "sgb1_65",
    confidence: "hoch",
    comment: "Bei Unzumutbarkeit oder eigenem Beschaffungsvorteil der Behörde greift § 65 SGB I als Ausnahme.",
  },
  {
    relationKey: "grenzen_exception",
    persona: "research",
    choice: "zustimmen",
    confidence: "mittel",
    comment: "Bildet die gesetzliche Schrankenfunktion gegenüber § 60 SGB I im Kern ab.",
  },
  {
    relationKey: "grenzen_exception",
    persona: "administration",
    choice: "ablehnen",
    fundstelle: "§ 65 Abs. 1 Nr. 1, 2 SGB I",
    quellenstand: "2026-11-29",
    normKey: "sgb1_65",
    confidence: "mittel",
    comment: "Einspruch: Die Pflicht zur Angabe von Tatsachen nach § 60 Abs. 1 SGB I entfällt nicht pauschal, sondern nur für den unzumutbaren Teil.",
  },

  // 7) meldepflicht_meldeversaumnis_triggers -> strittig (2 agree + 1 cited objection/ablehnen)
  {
    relationKey: "meldepflicht_meldeversaumnis_triggers",
    persona: "administration",
    choice: "zustimmen",
    fundstelle: "§ 59 SGB II",
    quellenstand: "2026-11-29",
    normKey: "sgb2_59",
    confidence: "mittel",
    comment: "Ein Verstoß gegen die Meldepflicht eröffnet den Tatbestand des Meldeversäumnisses.",
  },
  {
    relationKey: "meldepflicht_meldeversaumnis_triggers",
    persona: "research",
    choice: "zustimmen",
    confidence: "mittel",
    comment: "Auslösender Zusammenhang zwischen Meldeaufforderung und Prüfungsfolgen besteht.",
  },
  {
    relationKey: "meldepflicht_meldeversaumnis_triggers",
    persona: "law",
    choice: "ablehnen",
    fundstelle: "§ 32 Abs. 1 Satz 2 SGB II",
    quellenstand: "2026-11-29",
    confidence: "hoch",
    comment: "Einspruch: Ohne fehlenden wichtigen Grund und ordnungsgemäße Rechtsfolgenbelehrung löst die Meldepflicht kein Meldeversäumnis aus.",
  },

  // 8) pflichtverletzung_versagung_related -> korrektur_vorgeschlagen (1 agree + 1 eingrenzen + 1 alternative)
  {
    relationKey: "pflichtverletzung_versagung_related",
    persona: "advice",
    choice: "eingrenzen",
    scopeNote: "Nur abzugrenzen, weil §§ 31 ff. SGB II und § 66 SGB I unterschiedliche Rechtsgrundlagen haben und nicht kumulativ angewandt werden dürfen.",
    fundstelle: "§ 31 Abs. 1 SGB II",
    quellenstand: "2026-11-29",
    normKey: "sgb2_31",
    confidence: "hoch",
    comment: "Keine Vermischung von Leistungsminderung und Versagung wegen fehlender Mitwirkung.",
  },
  {
    relationKey: "pflichtverletzung_versagung_related",
    persona: "law",
    choice: "alternative",
    alternativePredicate: "exception_to",
    fundstelle: "§ 66 Abs. 1 SGB I",
    quellenstand: "2026-11-29",
    normKey: "sgb1_66",
    confidence: "mittel",
    comment: "Die allgemeine Mitwirkungsversagung tritt hinter spezielle Tatbestände zurück.",
  },
  {
    relationKey: "pflichtverletzung_versagung_related",
    persona: "administration",
    choice: "zustimmen",
    confidence: "niedrig",
    comment: "Lockere inhaltliche Nähe beider Rechtsfolgen bleibt als Orientierung hilfreich.",
  },

  // 9) einstweilig_versagung_related -> fachlich_abgelehnt (3 cited rejections)
  {
    relationKey: "einstweilig_versagung_related",
    persona: "law",
    choice: "ablehnen",
    fundstelle: "§ 86b Abs. 2 SGG",
    quellenstand: "2026-11-29",
    normKey: "sgg_86b",
    confidence: "hoch",
    comment: "Abgelehnt: Der einstweilige Rechtsschutz ist ein prozessuales Sicherungsmittel und kein Oberbegriff einer materiellen Versagung.",
  },
  {
    relationKey: "einstweilig_versagung_related",
    persona: "research",
    choice: "ablehnen",
    fundstelle: "§ 86b Abs. 2 Satz 2 SGG",
    quellenstand: "2026-11-29",
    normKey: "sgg_86b",
    confidence: "hoch",
    comment: "Verwechslung von gerichtlichem Eilverfahren und behördlicher Versagungsentscheidung.",
  },
  {
    relationKey: "einstweilig_versagung_related",
    persona: "advice",
    choice: "ablehnen",
    fundstelle: "§ 66 Abs. 1 SGB I",
    quellenstand: "2026-11-29",
    normKey: "sgb1_66",
    confidence: "hoch",
    comment: "Inhaltlich unzutreffend; das Modell-Ergebnis muss korrigiert werden.",
  },

  // 10) unterkunft_einstweilig_broader -> offen (1 solo vote < quorum 3)
  {
    relationKey: "unterkunft_einstweilig_broader",
    persona: "advice",
    choice: "zustimmen",
    fundstelle: "§ 86b Abs. 2 SGG",
    quellenstand: "2026-11-29",
    normKey: "sgg_86b",
    confidence: "mittel",
    comment: "Erste Prüfung: Existenzsichernde Unterkunftsbedarfe begründen regelmäßig Eilbedürftigkeit.",
  },

  // 11) versagung_unterkunft_stale -> offen due to changed relationDigest (3 votes cast on stalePriorRelation!)
  {
    relationKey: "versagung_unterkunft_stale",
    persona: "advice",
    choice: "zustimmen",
    againstPriorDigest: true,
    fundstelle: "§ 66 Abs. 1 SGB I",
    quellenstand: "2026-11-29",
    normKey: "sgb1_66",
    confidence: "mittel",
    comment: "Alte Stimme vor Aktualisierung der Fundstelle und Geltungszeit auf Fassungsstand 2025.",
  },
  {
    relationKey: "versagung_unterkunft_stale",
    persona: "law",
    choice: "zustimmen",
    againstPriorDigest: true,
    confidence: "mittel",
    comment: "Stimme auf älterem Relations-Digest; nach Aufnahme des § 22 SGB II neu zu sichten.",
  },
  {
    relationKey: "versagung_unterkunft_stale",
    persona: "research",
    choice: "zustimmen",
    againstPriorDigest: true,
    confidence: "mittel",
    comment: "Dokumentiert das automatische Veralten einer Stimme bei Änderung des Relation-Digests.",
  },
];

function deterministicIsoTimestamp(sequence: number): string {
  const totalSeconds = sequence * 15;
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `2026-12-01T09:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}.000Z`;
}

/**
 * Drafts all synthetic walkthrough votes using `@mappingthelaw/vote-form/draft`,
 * throwing immediately if any ballot fails validation.
 */
export function buildWalkthroughVotes(model: WalkthroughModel): BuiltWalkthroughVotes {
  const currentPkg = releaseToPackage(model.release);
  const priorPkg = releaseToPackage({
    ...model.release,
    relations: [model.stalePriorRelation],
  });
  const currentById = new Map(currentPkg.relations.map((r) => [r.id, r]));
  const priorById = new Map(priorPkg.relations.map((r) => [r.id, r]));

  const orderedVotes: OrderedExpertVote[] = [];
  const provVotes: ProvenanceVote[] = [];
  const origins = new Map<string, ProvenanceOrigin>();
  const commentsByVoteId = new Map<string, { comment: string; scopeNote?: string; alternativePredicate?: string }>();

  for (const [index, spec] of BALLOT_SPECS.entries()) {
    const sequence = index + 1;
    const voteId = `vote-walkthrough-${String(sequence).padStart(2, "0")}`;
    const relationId = model.relationIds[spec.relationKey];
    const targetRel = spec.againstPriorDigest ? priorById.get(relationId) : currentById.get(relationId);
    if (!targetRel) {
      throw new Error(`Missing PackageRelation for ${spec.relationKey} (${relationId})`);
    }

    const form: VoteForm = {
      ...EMPTY_FORM,
      expertId: syntheticPersonas[spec.persona].id,
      choice: spec.choice,
      fundstelle: spec.fundstelle ?? "",
      quellenstand: spec.quellenstand ?? "",
      scopeNote: spec.scopeNote ?? "",
      alternativePredicate: spec.alternativePredicate ?? "",
      comment: spec.comment,
      confidence: spec.confidence ?? "",
      statementAccepted: true,
    };

    const drafted = draftVote(form, targetRel, voteId);
    if (!drafted.ok) {
      throw new Error(`Invalid synthetic ballot ${voteId}: ${drafted.problems.join(", ")}`);
    }

    const expertVote: ExpertVote = drafted.vote;
    orderedVotes.push({ order: sequence, vote: expertVote });
    commentsByVoteId.set(voteId, {
      comment: spec.comment,
      ...(spec.scopeNote ? { scopeNote: spec.scopeNote } : {}),
      ...(spec.alternativePredicate ? { alternativePredicate: spec.alternativePredicate } : {}),
    });

    provVotes.push({
      id: expertVote.id,
      relationId: expertVote.relationId,
      relationDigest: expertVote.relationDigest,
      expertId: expertVote.expertId,
      choice: expertVote.choice,
      sequence,
      ...(expertVote.citation
        ? {
            citation: {
              fundstelle: expertVote.citation.fundstelle,
              quellenstand: expertVote.citation.quellenstand,
              ...(spec.normKey ? { normKey: spec.normKey } : {}),
            },
          }
        : {}),
    });
    origins.set(voteId, {
      synthetic: true,
      time: deterministicIsoTimestamp(sequence),
    });
  }

  return { orderedVotes, provVotes, origins, commentsByVoteId };
}
