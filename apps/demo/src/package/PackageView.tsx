import { isIsoDate, relationsAt, type ApplicabilityAtDate } from "@mappingthelaw/core";
import { useEffect, useRef, useState } from "preact/hooks";
import type { Sample, SampleNorm, SampleRelation } from "../sample/types.js";
import { relationsOfNorm, type GraphLinks, type ListTarget } from "@mappingthelaw/graph-links";
import { RelationFacts, SeeInGraph } from "@mappingthelaw/relation-details";
import { VotePanel } from "@mappingthelaw/vote-form";
import { dataLang, pick } from "@mappingthelaw/explorer/language";
import {
  conceptLabel,
  formatDate,
  modelsDisagree,
  predicateLabel,
  reviewOrder,
  statement,
} from "@mappingthelaw/package-text";

interface Props {
  sample: Sample;
  /** Relation ids shown expanded on first render (used by tests). */
  initiallyOpen?: readonly string[];
  initialDate?: string;
  /** What the address asks for. */
  target?: ListTarget | null;
  /** Links into the graph; left out for graphs it does not show. */
  links?: GraphLinks | undefined;
  explorerUrl?: string;
}

const dateLabels: Record<ApplicabilityAtDate, string> = {
  applies: pick("Im Zeitraum", "Within the period"),
  does_not_apply: pick("Außerhalb des Zeitraums", "Outside the period"),
  unknown: pick("Zeitraum unbekannt", "Period unknown"),
};

export function PackageView({ sample, initiallyOpen = [], initialDate = "", target = null, links, explorerUrl = "./explorer/" }: Props) {
  const normShown = target && "norm" in target ? target.norm : null;
  const found = findTarget(sample, target);
  const [open, setOpen] = useState<ReadonlySet<string>>(() => new Set(found ? [...initiallyOpen, found] : initiallyOpen));
  const list = useRef<HTMLDivElement>(null);
  const notice = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    // The form brings itself into view and takes the focus.
    if (!target || "form" in target) return;
    const element = list.current?.querySelector<HTMLElement>("[data-target] .relation-toggle") ?? notice.current;
    element?.scrollIntoView({ block: "start" });
    element?.focus({ preventScroll: true });
  }, []);
  const [date, setDate] = useState(initialDate);
  const dateField = useRef<HTMLInputElement>(null);
  const all = reviewOrder(sample);
  const ofNorm = normShown === null ? null : new Set(relationsOfNorm(sample, normShown).map((r) => r.id));
  const relations = ofNorm ? all.filter((r) => ofNorm.has(r.id)) : all;
  const disagreeing = relations.filter((r) => modelsDisagree(r.modelAssessment)).length;
  const byId = new Map(
    isIsoDate(date) ? relationsAt(sample, date).map(({ relation, status }) => [relation.id, status]) : [],
  );
  const counts = { applies: 0, does_not_apply: 0, unknown: 0 };
  for (const status of byId.values()) counts[status]++;

  const toggle = (id: string) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <>
      <p class="back">
        <a href="#">{pick("← Zur Startseite", "← To the start page")}</a>
      </p>
      <h1 tabIndex={-1}>{pick(`Prüfpaket „${sample.package}“`, `Review package “${sample.package}”`)}</h1>
      <p class="lead">
        {sample.scope} · {relations.length} {pick("Verbindungen", "relations")} · {pick("Datenstand", "data as of")} {formatDate(sample.knownAt)}
      </p>
      <p class="note" lang="de">{sample.note}</p>
      <p>
        <a class="button" href={explorerUrl}>
          {pick("Graph ansehen", "See the graph")}
        </a>{" "}
        <a class="button secondary" href="#diagramm">
          {pick("Als Diagramm ansehen", "See as a diagram")}
        </a>
      </p>

      <h2>{pick("Verbindungen", "Relations")}</h2>
      <p class="summary">
        {pick(`Bei ${disagreeing} von ${relations.length} Verbindungen sind sich die Modelle uneinig. Sie stehen oben, weil dort eine fachliche Prüfung am meisten bringt. Öffnen Sie eine Verbindung, um ihre Angaben zu sehen.`,
          `The models disagree on ${disagreeing} of ${relations.length} relations. They come first, because an expert review helps most there. Open a relation to see its details.`)}
      </p>

      <div class="date-review">
        <label for="review-date">{pick("Stichtag", "Reference date")}</label>
        <input
          id="review-date"
          ref={dateField}
          type="date"
          max="9999-12-31"
          value={date}
          aria-describedby="date-review-note"
          onInput={(event) => setDate(event.currentTarget.value)}
        />
        {date && (
          <button type="button" class="date-clear" onClick={() => {
            setDate("");
            dateField.current?.focus();
          }}>
            {pick("Datum löschen", "Clear date")}
          </button>
        )}
        <p id="date-review-note" class="muted">
          {pick("Der Stichtag wertet die Zeitangaben im Datensatz aus.", "The reference date evaluates the time information in the data.")}
        </p>
        <p class="date-results" role="status">
          {byId.size > 0 && (
            <>{counts.applies} {pick("im Zeitraum", "within")} · {counts.does_not_apply} {pick("außerhalb", "outside")} · {counts.unknown} {pick("unbekannt", "unknown")}</>
          )}
        </p>
      </div>

      {normShown !== null && (
        <p class="note" ref={notice} tabIndex={-1}>
          {relations.length > 0
            ? pick(`Verbindungen zu ${normName(sample, normShown)}. `, `Relations of ${normName(sample, normShown)}. `)
            : pick("Zu dieser Norm gibt es in diesem Graphen keine Verbindungen. ", "This graph has no relations for this provision. ")}
          <a href="#paket">{pick("Alle Verbindungen zeigen", "Show all relations")}</a>
        </p>
      )}
      {target && "relation" in target && !found && (
        <p class="note" ref={notice} tabIndex={-1}>
          {pick("Diese Verbindung ist im angezeigten Graphen nicht enthalten.", "This relation is not in the graph shown.")}
        </p>
      )}
      <div ref={list}>
      <ol class="relations">
        {relations.map((rel, index) => (
          <RelationItem
            key={rel.id}
            sample={sample}
            rel={rel}
            panelId={`relation-${index + 1}`}
            isOpen={open.has(rel.id)}
            dateStatus={byId.get(rel.id)}
            onToggle={() => toggle(rel.id)}
            isTarget={rel.id === found}
            formOpen={rel.id === found && Boolean(target && "form" in target)}
            links={links}
            explorerUrl={explorerUrl}
          />
        ))}
      </ol>
      </div>
    </>
  );
}

/** The relation an address asks for; for the form, the first of the review order. */
function findTarget(sample: Sample, target: ListTarget | null): string | undefined {
  if (!target || "norm" in target) return undefined;
  if ("form" in target) return reviewOrder(sample)[0]?.id;
  return sample.relations.find((r) => r.id === target.relation)?.id;
}

const normName = (sample: Sample, id: string) => sample.norms.find((n) => n.paragraph === id)?.citation ?? id;

interface ItemProps {
  sample: Sample;
  rel: SampleRelation;
  panelId: string;
  isOpen: boolean;
  dateStatus: ApplicabilityAtDate | undefined;
  onToggle: () => void;
  isTarget: boolean;
  formOpen: boolean;
  links: GraphLinks | undefined;
  explorerUrl: string;
}

function RelationItem({ sample, rel, panelId, isOpen, dateStatus, onToggle, isTarget, formOpen, links, explorerUrl }: ItemProps) {
  const disagree = modelsDisagree(rel.modelAssessment);
  return (
    <li class="relation" data-target={isTarget ? "" : undefined}>
      <h3 class="relation-heading">
        <button type="button" class="relation-toggle" aria-expanded={isOpen} aria-controls={panelId} onClick={onToggle}>
          <span class="status-chip">
            <span class="mark" aria-hidden="true">
              ●
            </span>
            {pick("offen", "open")}
          </span>
          <span class="triple">
            <span lang={dataLang}>{conceptLabel(sample, rel.s)}</span> <span class="predicate">{predicateLabel(rel.p)}</span>{" "}
            <span lang={dataLang}>{conceptLabel(sample, rel.o)}</span>
          </span>
          {disagree && <span class="flag">{pick("Modelle uneinig", "Models disagree")}</span>}
          {dateStatus && <span class="date-status">{dateLabels[dateStatus]}</span>}
        </button>
      </h3>
      {isOpen && <RelationDetails sample={sample} rel={rel} id={panelId} formOpen={formOpen} links={links} explorerUrl={explorerUrl} />}
    </li>
  );
}

interface DetailsProps {
  sample: Sample;
  rel: SampleRelation;
  id: string;
  formOpen: boolean;
  links: GraphLinks | undefined;
  explorerUrl: string;
}

function RelationDetails({ sample, rel, id, formOpen, links, explorerUrl }: DetailsProps) {
  const hrefs = links && {
    concept: (concept: string) => `${explorerUrl}${links.concept(concept)}`,
    norms: (norm: SampleNorm) => links.norms(norm).map(({ label, hash }) => ({ label, href: `${explorerUrl}${hash}` })),
  };
  return (
    <div class="relation-details" id={id}>
      {links && (
        <p class="relation-actions">
          <SeeInGraph href={`${explorerUrl}${links.relation(rel)}`} name={statement(sample, rel)} />
        </p>
      )}
      <RelationFacts graph={sample} relation={rel} hrefs={hrefs} />
      <VotePanel rel={rel} idPrefix={`${id}-vote`} initiallyOpen={formOpen} />
    </div>
  );
}
