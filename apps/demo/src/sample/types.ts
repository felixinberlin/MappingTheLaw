// Shape of the demo's sample snapshot (format "mappingthelaw-sample-v0").
// This is a demo format, not the exchange format planned in roadmap M1.

export type Predicate = "related_to" | "requires" | "broader_than" | "part_of" | (string & {});

export interface Applicability {
  mode: "atemporal" | "open_ended" | (string & {});
  from?: string;
  until?: string;
}

export interface ModelAssessment {
  asked: number;
  answered: number;
  /** Answered "ja" to this relation. */
  agree: number;
  /** Named this relation's type in a neighbouring question ("anders: <same type>"): support, carried over. */
  carried: number;
  reject: number;
  counterProposal: number;
}

export interface SampleRelation {
  id: string;
  s: string;
  p: Predicate;
  o: string;
  applicability: Applicability;
  modelAssessment: ModelAssessment;
  /** "maintainer" when the project curated the relation; never an expert review. */
  curation: "maintainer" | null;
  /** Always "offen" in this demo: no expert has voted yet. */
  expertStatus: "offen";
}

/** A governed_by link from a concept to a paragraph of the package. */
export interface SampleNormLink {
  id: string;
  concept: string;
  /** Paragraph number of SGB I, e.g. "66". */
  paragraph: string;
  applicability: Applicability;
  modelAssessment: ModelAssessment;
  curation: "maintainer" | null;
  expertStatus: "offen";
}

export interface SampleConcept {
  id: string;
  label: string;
  definition: string | null;
  /** Paragraph numbers of SGB I the concept belongs to, e.g. "66". */
  paragraphs: string[];
}

export interface SampleNorm {
  paragraph: string;
  citation: string;
  title: string | null;
  url: string;
  /** Day the norm text was compared with the official source; null if unknown. */
  checkedAt: string | null;
}

export interface Sample {
  format: "mappingthelaw-sample-v0";
  package: string;
  scope: string;
  knownAt: string;
  source: { repository: string; commit: string };
  note: string;
  concepts: SampleConcept[];
  norms: SampleNorm[];
  relations: SampleRelation[];
  normLinks: SampleNormLink[];
}
