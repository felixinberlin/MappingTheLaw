// The site's languages. Mapping the Law's data is German; the pages of the site
// (demo, explorer) also speak English (decision E21, revised 07.12.2026).
// The packages ship German and take the English words from here.
import { germanText, type GraphText, type GraphTextKey } from "@mappingthelaw/graph-viewer";
import { setGraphLoaderText, type GraphLoaderText } from "@mappingthelaw/graph-loader";
import { setPackageText, type PackageText, type PredicateWords } from "@mappingthelaw/package-text";
import { setRelationDetailsText, type RelationDetailsText } from "@mappingthelaw/relation-details";
import { setVoteFormText, type VoteFormText } from "@mappingthelaw/vote-form";

export type Language = "de" | "en";
const STORAGE = "mtl-language";

/** ?lang=en or ?lang=de chooses and is remembered; otherwise the last choice; otherwise German. */
function chooseLanguage(): Language {
  if (typeof window === "undefined") return "de";
  const asked = new URLSearchParams(window.location.search).get("lang");
  if (asked === "en" || asked === "de") {
    try { window.localStorage.setItem(STORAGE, asked); } catch { /* private mode: only this page */ }
    return asked;
  }
  try { return window.localStorage.getItem(STORAGE) === "en" ? "en" : "de"; } catch { return "de"; }
}

export const language: Language = chooseLanguage();
export const isEnglish = language === "en";

/** The same address in the other language; the hash (list, diagram, selection) stays. */
export function otherLanguageHref(): string {
  if (typeof window === "undefined") return `?lang=${isEnglish ? "de" : "en"}`;
  const url = new URL(window.location.href);
  url.searchParams.set("lang", isEnglish ? "de" : "en");
  return url.search + url.hash;
}

/**
 * Brings the switch link up to date just before it is used: the explorer changes the
 * address with history.replaceState, which fires no event a render could follow.
 */
export function refreshLanguageHref(event: Event): void {
  (event.currentTarget as Element | null)?.setAttribute("href", otherLanguageHref());
}

/** Language of the data (terms, provisions, quotations), where it differs from the page. */
export const dataLang: "de" | undefined = isEnglish ? "de" : undefined;

/** The link to the other language, in that language. */
export const otherLanguage = isEnglish
  ? { label: "Deutsch", lang: "de" }
  : { label: "English", lang: "en" };

/** Picks the text of the current language. */
export const pick = <T,>(de: T, en: T): T => (isEnglish ? en : de);

export const PREDICATE_WORDS_EN: Readonly<Record<string, PredicateWords>> = {
  requires: { short: "requires", sentence: "{s} requires {o}.", description: "A procedure or rule depends explicitly on something else." },
  triggers: { short: "can trigger", sentence: "{s} can trigger {o}.", description: "An event can, under certain conditions, set a procedure in motion." },
  exception_to: { short: "is an exception to", sentence: "{s} is an exception to {o}.", description: "If the one is established, the other is not applied or is excused. Whether the exception applies in an individual case, the relation does not say." },
  evidence_for: { short: "can prove", sentence: "{s} can prove {o}.", description: "A document or piece of evidence shows that something is the case. Whether it is enough in an individual case, the relation does not say." },
  asks_for: { short: "asks for", sentence: "{s} asks for {o}.", description: "A form asks for this document at the cited place. Whether it is legally required, or may be asked for in an individual case, the relation does not say." },
  identifies: { short: "identifies", sentence: "{s} identifies {o}.", description: "A number or file reference names exactly one person, household or case. It says nothing about rights and duties." },
  part_of: { short: "is part of", sentence: "{s} is part of {o}.", description: "In a given context, one term is a component of another." },
  broader_than: { short: "is broader than", sentence: "{s} is a broader term than {o}.", description: "One term is more general than another. Only where stated explicitly; no inferred hierarchy." },
  supersedes: { short: "supersedes", sentence: "{s} supersedes {o}.", description: "A version explicitly replaces an earlier one. That does not automatically mean the law was repealed." },
  governed_by: { short: "is governed by", sentence: "{s} is governed by {o}.", description: "A term is governed by a specific provision. Its interpretation has to be checked separately." },
  related_to: { short: "is related to", sentence: "{s} is related to {o}.", description: "A weak link: no dependency, no equality and no legal conclusion." },
  close_match: { short: "closely matches", sentence: "{s} closely matches {o}.", description: "Similar meaning, but not exactly the same." },
  exact_match: { short: "means the same as", sentence: "{s} means the same as {o}.", description: "Both entries name the same term (a duplicate). Nothing is merged." },
};

export const PACKAGE_TEXT_EN: PackageText = {
  date: "{y}-{m}-{d}",
  quoted: "“{label}”",
  atemporal: "no time limits in the data",
  fromUntil: "from {from} to {until}",
  since: "since {from}",
  until: "until {until}",
  periodMissing: "period not recorded",
  noAnswer: "No answer from {asked} models asked",
  support: "{support} of {answered} answering models agree",
  agreeOne: "{n} agrees directly",
  agreeMany: "{n} agree directly",
  carried: "{n} via a neighbouring question",
  rejectOne: "{n} rejects",
  rejectMany: "{n} reject",
  counterOne: "{n} counter-proposal",
  counterMany: "{n} counter-proposals",
  silent: "{n} without an answer",
  laterRound: "Round {n}: {agree} of {asked} reviewers for this relation",
  later: "Later review: {agree} of {asked} reviewers for this relation",
  unknownSentence: "{s} – {p} – {o}.",
};

export const RELATION_DETAILS_TEXT_EN: RelationDetailsText = {
  evidence: "Evidence",
  norms: "Provisions",
  governedIn: "Governed by",
  fromDataNoReview: "(assignment from the data, no expert review)",
  moreParagraphs: "More sections on these terms ({n})",
  paragraphs: "Sections on these terms",
  period: "Recorded period",
  models: "Models",
  noExpertReview: "(no expert review)",
  curation: "Screening",
  curated: "screened by the project",
  notCurated: "not yet screened",
  expertStatus: "Expert status",
  openStatus: "open · no votes from experts yet",
  noDefinition: "No description in the data.",
  opensGii: " (opens gesetze-im-internet.de in a new window, German)",
  sourceDate: "Source as of {date}",
  sourceDateMissing: "source date not recorded",
  wording: "Wording (German)",
  wordingOf: " of {citation}",
  checkedEvidence: "Checked evidence available.",
  uncheckedEvidence: "No checked evidence; the check is pending.",
  authored: "Evidence compiled by the project",
  statusSeparate: "(expert status separate)",
  cited: "Named by models for this relation",
  limiting: "Exceptions and special rules",
  limitingNoSupport: "(do not support the relation)",
  noCitation: "No citation is given for this relation; see the provisions for the terms.",
  seeInGraph: "See in the graph",
};

export const VOTE_FORM_TEXT_EN: VoteFormText = {
  agree: "Correct as stated",
  agreeHint: "The statement is correct.",
  limit: "Correct only with limits",
  limitHint: "It applies only under conditions. With evidence.",
  reject: "Not correct",
  rejectHint: "The statement is not correct. With evidence.",
  alternative: "Different relation",
  alternativeHint: "The terms are connected differently. With evidence.",
  open: "Assess this relation",
  title: "Your assessment",
  trial: "For trying out",
  intro: "The project does not accept real votes yet. Nothing is sent; at the end a file is created on your device.",
  guide: "Guide: reviewing a relation (GitHub, new tab, German)",
  problemOne: "One entry is missing or does not fit:",
  problemMany: "{n} entries are missing or do not fit:",
  question: "What do you think of this statement?",
  scope: "What does the statement apply to only?",
  predicate: "Which relation is correct instead?",
  choose: "please choose",
  citation: "Citation",
  citationExample: "§ 66 Abs. 3 SGB I",
  sourceDate: "Source as of",
  comment: "Comment",
  commentHint: "optional, nothing from individual cases",
  pseudonym: "Pseudonym",
  confidence: "Confidence",
  noAnswer: "not stated",
  high: "high",
  medium: "medium",
  low: "low",
  statement: "I give a general expert assessment of an abstract relation, on my own responsibility and not for my employer or client. I give no details from specific cases and use no information subject to a duty of confidentiality. My assessment is not legal advice in an individual case. I agree that it is published under my pseudonym, and I can withdraw this consent at any time.",
  statementOriginal: "Translation. The German wording is the one you agree to:",
  create: "Create vote",
  notMyField: "Not my field",
  required: "required",
  optional: "optional",
  ready: "Your file is ready",
  recapChoice: "Assessment",
  recapScope: "Applies only to",
  recapInstead: "Instead",
  recapEvidence: "Evidence",
  recapDate: "{citation}, as of {date}",
  download: "Download file",
  nothingSent: "Nothing was sent or stored. The file shows what a vote looks like. The confidential way to hand it in and the reviewed consent text are still missing; please do not submit it publicly.",
  fileContent: "Content of",
  problems: {
    expert_id_invalid: "Give a pseudonym in the form exp-… (lower-case letters, digits, hyphen).",
    choice_missing: "Choose an assessment.",
    statement_missing: "Agree to the declaration for the vote.",
    citation_required: "An objection needs a citation.",
    citation_incomplete: "Give the citation and the source date.",
    predicate_required: "Which relation is correct instead?",
    predicate_unchanged: "The proposed relation is the same as before.",
    scope_required: "Describe what the relation applies to only.",
    case_data_suspected: "The text looks like details from an individual case (number, address, date of birth, phone …). Please keep it general.",
    unknown_expert: "The pseudonym is not in the register.",
  },
};

export const GRAPH_LOADER_TEXT_EN: GraphLoaderText = {
  invalidJson: "The file is not valid JSON.",
  moreProblems: "… and {n} more problems.",
  size: "{relations} relations, {normLinks} links to provisions, {concepts} terms, data as of {date}",
  example: "Example “{name}” ({scope}) · {size}",
  release: "Whole graph, {name} · {size}",
  editionMissing: " · {n} statements of the edition are missing from the graph",
  edition: "Edition from {file} on “{name}” · {size}{missing}",
  file: "Own graph “{name}” from {file} · {size}",
  releaseFailed: "The release could not be loaded: {error}",
  region: "Graph shown",
  heading: "Load your own graph",
  load: "Load graph",
  loading: "Loading …",
  loadRelease: "Load the whole graph (release {version})",
  reset: "Restore the example",
  explain: "The whole graph comes from the published release. A graph package (for example an export of your own knowledge base) replaces the example; an edition (snapshot) selects from the loaded graph the statements it contains. The file stays in your browser. Nothing is uploaded.",
  notLoaded: "The file was not loaded:",
};

const GRAPH_EN: Readonly<Record<string, string>> = {
  canvas: "Interactive knowledge graph. Nodes and relations can also be selected in the list below the graph.",
  relationType: "Relation type",
  allTypes: "All relations",
  legalDate: "Legal date (optional)",
  count: "{nodes} nodes · {edges} relations",
  removeFocus: "Show the whole network",
  viewControls: "Control the graph view",
  zoomIn: "Zoom in",
  zoomOut: "Zoom out",
  fit: "Fit everything",
  arrangeGroups: "Arrange by groups",
  relayout: "Rearrange",
  reset: "Reset",
  fullscreen: "Full screen",
  exitFullscreen: "Exit full screen",
  concept: "Term",
  norm: "Provision",
  agreed: "Validity agreed",
  unsettled: "Validity open or disputed",
  "groups.FACT": "Facts",
  "groups.EVIDENCE": "Evidence",
  "groups.DOCUMENT_TYPE": "Documents and letters",
  "groups.PROCEDURE": "Procedures",
  "groups.DEADLINE": "Deadlines",
  "groups.ADMINISTRATIVE_ACTION": "Action by the authority",
  "groups.LEGAL_CONSEQUENCE": "Legal consequences",
  "groups.BENEFIT": "Benefits",
  "groups.LEGAL_CONCEPT": "Legal concepts",
  "groups.OTHER": "Other terms",
  "laws.sgb2": "SGB II",
  "laws.sgb1": "SGB I",
  "laws.sgb10": "SGB X",
  "laws.sgg": "SGG",
  "laws.other": "Other laws",
  selection: "Selection and reasons",
  choose: "Discover a relation",
  neighborhood: "Direct neighbourhood only",
  connections: "{count} direct relations",
  relation: "Relation",
  accessible: "Select nodes and relations as a list",
  nodes: "Nodes",
  relations: "Relations",
  showSelection: "See selection and details",
  "predicateNames.broader_than": "Broader than",
  "predicateNames.part_of": "Part of",
  "predicateNames.requires": "Requires",
  "predicateNames.triggers": "Can trigger",
  "predicateNames.supersedes": "Supersedes",
  "predicateNames.governed_by": "Governed by",
  "predicateNames.related_to": "Related",
  "predicateNames.close_match": "Similar meaning",
  "predicateNames.exact_match": "Same term",
  "predicateNames.identifies": "Identifies",
  "predicateNames.evidence_for": "Can prove",
  "predicateNames.asks_for": "Asks for",
  "predicateNames.exception_to": "Exception to",
  unavailable: "This term or relation is not in the current graph.",
  stepper: "Step through the relations",
  previous: "Previous",
  next: "Next",
  position: "{index} of {total}",
  stepStart: "{total} relations",
  arrowHint: "Also with the arrow keys ← →",
  search: "Search for a term or provision",
  searchHint: "For example: Einkommen, Mitwirkung or § 22 (terms are German)",
  empty: "No matching relation found.",
};

/** All English viewer keys, for the test that checks every German key has one. */
export const GRAPH_TEXT_EN_KEYS: readonly string[] = Object.keys(GRAPH_EN);

const fill = (text: string, params: Readonly<Record<string, string | number>>) =>
  text.replace(/\{(\w+)\}/g, (all, name: string) => (Object.hasOwn(params, name) ? String(params[name]) : all));

/** The viewer's words in English; a group or type only the data knows keeps its name. */
export const englishGraphText: GraphText = (key: GraphTextKey, params = {}) =>
  Object.hasOwn(GRAPH_EN, key) ? fill(GRAPH_EN[key]!, params) : germanText(key, params);

/** The viewer's words for this page. */
export const graphText: GraphText = isEnglish ? englishGraphText : germanText;

/** Sets the language of the page and of the packages. Call once, before rendering. */
export function applyLanguage(page: { title: string; description: string }): void {
  if (typeof document !== "undefined") {
    document.documentElement.lang = language;
    if (isEnglish) {
      document.title = page.title;
      document.querySelector('meta[name="description"]')?.setAttribute("content", page.description);
    }
  }
  if (!isEnglish) return;
  setPackageText(PACKAGE_TEXT_EN, PREDICATE_WORDS_EN);
  setRelationDetailsText(RELATION_DETAILS_TEXT_EN);
  setVoteFormText(VOTE_FORM_TEXT_EN);
  setGraphLoaderText(GRAPH_LOADER_TEXT_EN);
}
