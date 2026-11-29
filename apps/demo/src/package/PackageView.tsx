import { isIsoDate, relationsAt, type ApplicabilityAtDate } from "@mappingthelaw/core";
import { useRef, useState } from "preact/hooks";
import type { Sample, SampleNorm, SampleRelation } from "../sample/types.js";
import { VotePanel } from "@mappingthelaw/vote-form";
import {
  conceptLabel,
  formatDate,
  modelBreakdown,
  modelSummary,
  modelsDisagree,
  normsFor,
  predicateLabel,
  reviewOrder,
  statement,
  validityText,
} from "@mappingthelaw/package-text";

interface Props {
  sample: Sample;
  /** Relation ids shown expanded on first render (used by tests). */
  initiallyOpen?: readonly string[];
  initialDate?: string;
}

const dateLabels: Record<ApplicabilityAtDate, string> = {
  applies: "Im Zeitraum",
  does_not_apply: "Außerhalb des Zeitraums",
  unknown: "Zeitraum unbekannt",
};

export function PackageView({ sample, initiallyOpen = [], initialDate = "" }: Props) {
  const [open, setOpen] = useState<ReadonlySet<string>>(() => new Set(initiallyOpen));
  const [date, setDate] = useState(initialDate);
  const dateField = useRef<HTMLInputElement>(null);
  const relations = reviewOrder(sample);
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
        <a href="#">← Zur Startseite</a>
      </p>
      <h1 tabIndex={-1}>Prüfpaket „{sample.package}“</h1>
      <p class="lead">
        {sample.scope} · {relations.length} Verbindungen · Datenstand {formatDate(sample.knownAt)}
      </p>
      <p class="note">{sample.note}</p>
      <p>
        <a class="button secondary" href="#diagramm">
          Als Diagramm ansehen
        </a>
      </p>

      <h2>Verbindungen</h2>
      <p class="summary">
        Bei {disagreeing} von {relations.length} Verbindungen sind sich die Modelle uneinig. Sie stehen
        oben, weil dort eine fachliche Prüfung am meisten bringt. Öffnen Sie eine Verbindung, um ihre
        Angaben zu sehen.
      </p>

      <div class="date-review">
        <label for="review-date">Stichtag</label>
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
            Datum löschen
          </button>
        )}
        <p id="date-review-note" class="muted">
          Der Stichtag wertet die Zeitangaben im Datensatz aus.
        </p>
        <p class="date-results" role="status">
          {byId.size > 0 && (
            <>{counts.applies} im Zeitraum · {counts.does_not_apply} außerhalb · {counts.unknown} unbekannt</>
          )}
        </p>
      </div>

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
          />
        ))}
      </ol>
    </>
  );
}

interface ItemProps {
  sample: Sample;
  rel: SampleRelation;
  panelId: string;
  isOpen: boolean;
  dateStatus: ApplicabilityAtDate | undefined;
  onToggle: () => void;
}

function RelationItem({ sample, rel, panelId, isOpen, dateStatus, onToggle }: ItemProps) {
  const disagree = modelsDisagree(rel.modelAssessment);
  return (
    <li class="relation">
      <h3 class="relation-heading">
        <button type="button" class="relation-toggle" aria-expanded={isOpen} aria-controls={panelId} onClick={onToggle}>
          <span class="status-chip">
            <span class="mark" aria-hidden="true">
              ●
            </span>
            offen
          </span>
          <span class="triple">
            {conceptLabel(sample, rel.s)} <span class="predicate">{predicateLabel(rel.p)}</span>{" "}
            {conceptLabel(sample, rel.o)}
          </span>
          {disagree && <span class="flag">Modelle uneinig</span>}
          {dateStatus && <span class="date-status">{dateLabels[dateStatus]}</span>}
        </button>
      </h3>
      {isOpen && <RelationDetails sample={sample} rel={rel} id={panelId} />}
    </li>
  );
}

function RelationDetails({ sample, rel, id }: { sample: Sample; rel: SampleRelation; id: string }) {
  const norms = normsFor(sample, rel);
  const concepts = [rel.s, rel.o]
    .map((cid) => sample.concepts.find((c) => c.id === cid))
    .filter((c) => c !== undefined);

  return (
    <div class="relation-details" id={id}>
      <p class="statement">{statement(sample, rel)}</p>
      <dl class="facts">
        <div>
          <dt>Belege</dt>
          <dd>
            <EvidenceFact rel={rel} />
          </dd>
        </div>
        <div>
          <dt>Normen</dt>
          <dd>
            {norms.governing.length > 0 && (
              <>
                <p class="sublabel">
                  Geregelt in <span class="muted">(Zuordnung aus den Daten, keine Fachprüfung)</span>
                </p>
                <NormList norms={norms.governing} />
              </>
            )}
            {norms.other.length > 0 &&
              (norms.governing.length > 0 ? (
                <details class="more-norms">
                  <summary>Weitere Paragraphen zu diesen Begriffen ({norms.other.length})</summary>
                  <NormList norms={norms.other} />
                </details>
              ) : (
                <>
                  <p class="sublabel">Paragraphen zu diesen Begriffen</p>
                  <NormList norms={norms.other} />
                </>
              ))}
          </dd>
        </div>
        <div>
          <dt>Erfasster Zeitraum</dt>
          <dd>{validityText(rel.applicability)}</dd>
        </div>
        <div>
          <dt>Modelle</dt>
          <dd>
            {modelSummary(rel.modelAssessment)} <span class="muted">(keine Fachprüfung)</span>
            <br />
            <span class="muted">{modelBreakdown(rel.modelAssessment)}</span>
          </dd>
        </div>
        <div>
          <dt>Sichtung</dt>
          <dd>
            {rel.curation === "maintainer" ? "vom Projekt gesichtet" : "noch nicht gesichtet"}{" "}
            <span class="muted">(keine Fachprüfung)</span>
          </dd>
        </div>
        <div>
          <dt>Fachstatus</dt>
          <dd>
            <span class="mark" aria-hidden="true">
              ●
            </span>{" "}
            offen · noch keine Stimmen von Fachleuten
          </dd>
        </div>
      </dl>
      {concepts.length > 0 && (
        <dl class="concepts">
          {concepts.map((concept) => (
            <div key={concept.id}>
              <dt>{concept.label}</dt>
              <dd>{concept.definition ?? "Keine Beschreibung in den Daten."}</dd>
            </div>
          ))}
        </dl>
      )}
      <VotePanel rel={rel} idPrefix={`${id}-vote`} />
    </div>
  );
}

function NormList({ norms }: { norms: SampleNorm[] }) {
  return (
    <ul class="norms">
      {norms.map((norm) => (
        <li key={norm.paragraph}>
          {norm.url ? (
            <a href={norm.url} target="_blank" rel="noopener noreferrer">
              {norm.citation}
              {norm.title ? ` – ${norm.title}` : ""}
              <span class="visually-hidden"> (öffnet gesetze-im-internet.de in neuem Fenster)</span>
            </a>
          ) : (
            <span>
              {norm.citation}
              {norm.title ? ` – ${norm.title}` : ""}
            </span>
          )}{" "}
          <span class="muted">
            {norm.checkedAt ? `Quellenstand ${formatDate(norm.checkedAt)}` : "Quellenstand nicht erfasst"}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Citations for the relation, with how far each can be trusted. */
function EvidenceFact({ rel }: { rel: SampleRelation }) {
  const cited = (rel.evidence ?? []).filter((e) => e.kind === "model_cited");
  const authored = (rel.evidence ?? []).filter((e) => e.kind === "authored");
  const status = rel.evidenceStatus === "geprueft"
    ? "Geprüfter Beleg vorhanden."
    : "Kein geprüfter Beleg; die Prüfung steht aus.";
  return (
    <>
      {authored.length > 0 && (
        <>
          <p class="sublabel">Geprüft</p>
          <EvidenceList items={authored} />
        </>
      )}
      {cited.length > 0 ? (
        <>
          <p class="sublabel">
            Von Modellen für diese Verbindung genannt <span class="muted">(keine Fachprüfung)</span>
          </p>
          <EvidenceList items={cited} />
        </>
      ) : (
        authored.length === 0 && <p class="muted">Für diese Verbindung ist keine Fundstelle genannt; siehe die Normen zu den Begriffen.</p>
      )}
      <span class="muted">{status}</span>
    </>
  );
}

function EvidenceList({ items }: { items: NonNullable<SampleRelation["evidence"]> }) {
  return (
    <ul class="norms">
      {items.map((item) => (
        <li key={item.fundstelle}>
          {item.url ? (
            <a href={item.url} target="_blank" rel="noopener noreferrer">
              {item.fundstelle}
              <span class="visually-hidden"> (öffnet gesetze-im-internet.de in neuem Fenster)</span>
            </a>
          ) : (
            <span>{item.fundstelle}</span>
          )}{" "}
          <span class="muted">{item.quellenstand ? `Quellenstand ${formatDate(item.quellenstand)}` : "Quellenstand nicht erfasst"}</span>
        </li>
      ))}
    </ul>
  );
}
