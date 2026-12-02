// SPDX-License-Identifier: Apache-2.0
// Shows one relation of a graph package. It never turns model results or
// curation into an expert status.
import type { GraphPackage, PackageNorm, PackageRelation } from "@mappingthelaw/core";
import { formatDate, modelBreakdown, modelSummary, normsFor, statement, validityText } from "@mappingthelaw/package-text";

/** Addresses for "Im Graph ansehen"; left out where there is no graph to open. */
export interface GraphHrefs {
  concept: (id: string) => string;
  norms: (norm: PackageNorm) => { label: string; href: string }[];
}

/** The statement and its facts. Model result, curation and expert status stay separate rows. */
export function RelationFacts({ graph: sample, relation: rel, hrefs }: { graph: GraphPackage; relation: PackageRelation; hrefs?: GraphHrefs | undefined }) {
  const norms = normsFor(sample, rel);
  const concepts = [rel.s, rel.o]
    .map((cid) => sample.concepts.find((c) => c.id === cid))
    .filter((c) => c !== undefined);

  return (
    <>
      <p class="statement">{statement(sample, rel)}</p>
      <dl class="facts">
        <div>
          <dt>Belege</dt>
          <dd>
            <RelationEvidence rel={rel} />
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
                <NormList norms={norms.governing} hrefs={hrefs} />
              </>
            )}
            {norms.other.length > 0 &&
              (norms.governing.length > 0 ? (
                <details class="more-norms">
                  <summary>Weitere Paragraphen zu diesen Begriffen ({norms.other.length})</summary>
                  <NormList norms={norms.other} hrefs={hrefs} />
                </details>
              ) : (
                <>
                  <p class="sublabel">Paragraphen zu diesen Begriffen</p>
                  <NormList norms={norms.other} hrefs={hrefs} />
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
              <dt>
                {concept.label}
                {hrefs && <SeeInGraph href={hrefs.concept(concept.id)} name={concept.label} />}
              </dt>
              <dd>{concept.definition ?? "Keine Beschreibung in den Daten."}</dd>
            </div>
          ))}
        </dl>
      )}
    </>
  );
}

function NormList({ norms, hrefs }: { norms: PackageNorm[]; hrefs?: GraphHrefs | undefined }) {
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
          {hrefs?.norms(norm).map(({ label, href }) => <SeeInGraph key={href} href={href} name={label} />)}
          <NormWording norm={norm} />
        </li>
      ))}
    </ul>
  );
}

export function NormWording({ norm }: { norm: PackageNorm }) {
  if (!norm.quote) return null;
  return (
    <details class="norm-wording">
      <summary>Wortlaut<span class="visually-hidden"> von {norm.citation}</span></summary>
      <blockquote>{norm.quote}</blockquote>
    </details>
  );
}

/** Citations for the relation, with how far each can be trusted. */
export function RelationEvidence({ rel }: { rel: Pick<PackageRelation, "evidence" | "evidenceStatus"> }) {
  const cited = (rel.evidence ?? []).filter((e) => e.kind === "model_cited");
  const authored = (rel.evidence ?? []).filter((e) => e.kind === "authored");
  const status = rel.evidenceStatus === "geprueft"
    ? "Geprüfter Beleg vorhanden."
    : "Kein geprüfter Beleg; die Prüfung steht aus.";
  return (
    <>
      {authored.length > 0 && (
        <>
          <p class="sublabel">
            Vom Projekt zusammengestellte Belege <span class="muted">(Fachstatus separat)</span>
          </p>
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

function EvidenceList({ items }: { items: NonNullable<PackageRelation["evidence"]> }) {
  return (
    <ul class="norms">
      {items.map((item) => (
        <li key={`${item.kind}|${item.fundstelle}|${item.note ?? ""}`}>
          {item.url ? (
            <a href={item.url} target="_blank" rel="noopener noreferrer">
              {item.fundstelle}
              <span class="visually-hidden"> (öffnet gesetze-im-internet.de in neuem Fenster)</span>
            </a>
          ) : (
            <span>{item.fundstelle}</span>
          )}{" "}
          <span class="muted">{item.quellenstand ? `Quellenstand ${formatDate(item.quellenstand)}` : "Quellenstand nicht erfasst"}</span>
          {item.note && <blockquote class="evidence-note">{item.note}</blockquote>}
        </li>
      ))}
    </ul>
  );
}

/** A link into the graph. The name is part of its accessible text, because several of them stand on one page. */
export function SeeInGraph({ href, name }: { href: string; name: string }) {
  return (
    <a class="see-in-graph" href={href}>
      <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6">
        <path d="m5 5 6 1.5M4.5 6l3 5.5M11.5 8 9 11.5" />
        <circle cx="3.5" cy="4" r="1.8" /><circle cx="12.5" cy="6.5" r="1.8" /><circle cx="8" cy="13" r="1.8" />
      </svg>
      Im Graph ansehen<span class="visually-hidden">: {name}</span>
    </a>
  );
}
