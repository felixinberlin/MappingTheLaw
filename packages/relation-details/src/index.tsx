// SPDX-License-Identifier: Apache-2.0
// The data (terms, provisions, quotations) is German on every page: it carries lang="de",
// so screen readers read it in German also when the words around it are English.
// Shows one relation of a graph package. It never turns model results or
// curation into an expert status.
import type { GraphPackage, PackageNorm, PackageRelation } from "@mappingthelaw/core";
import { t } from "./text.js";
import { formatDate, modelBreakdown, modelLater, modelSummary, normsFor, statement, validityText } from "@mappingthelaw/package-text";

/** Addresses for "Im Graph ansehen"; left out where there is no graph to open. */
export interface GraphHrefs {
  concept: (id: string) => string;
  norms: (norm: PackageNorm) => { label: string; href: string }[];
}

export { germanRelationDetailsText, setRelationDetailsText, type RelationDetailsText } from "./text.js";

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
          <dt>{t("evidence")}</dt>
          <dd>
            <RelationEvidence rel={rel} />
          </dd>
        </div>
        <div>
          <dt>{t("norms")}</dt>
          <dd>
            {norms.governing.length > 0 && (
              <>
                <p class="sublabel">
                  {t("governedIn")} <span class="muted">{t("fromDataNoReview")}</span>
                </p>
                <NormList norms={norms.governing} hrefs={hrefs} />
              </>
            )}
            {norms.other.length > 0 &&
              (norms.governing.length > 0 ? (
                <details class="more-norms">
                  <summary>{t("moreParagraphs", { n: norms.other.length })}</summary>
                  <NormList norms={norms.other} hrefs={hrefs} />
                </details>
              ) : (
                <>
                  <p class="sublabel">{t("paragraphs")}</p>
                  <NormList norms={norms.other} hrefs={hrefs} />
                </>
              ))}
          </dd>
        </div>
        <div>
          <dt>{t("period")}</dt>
          <dd>{validityText(rel.applicability)}</dd>
        </div>
        <div>
          <dt>{t("models")}</dt>
          <dd>
            {modelSummary(rel.modelAssessment)} <span class="muted">{t("noExpertReview")}</span>
            <br />
            <span class="muted">{modelBreakdown(rel.modelAssessment)}</span>
            {modelLater(rel.modelAssessment) && <><br /><strong>{modelLater(rel.modelAssessment)}</strong></>}
          </dd>
        </div>
        <div>
          <dt>{t("curation")}</dt>
          <dd>
            {rel.curation === "maintainer" ? t("curated") : t("notCurated")}{" "}
            <span class="muted">{t("noExpertReview")}</span>
          </dd>
        </div>
        <div>
          <dt>{t("expertStatus")}</dt>
          <dd>
            <span class="mark" aria-hidden="true">
              ●
            </span>{" "}
            {t("openStatus")}
          </dd>
        </div>
      </dl>
      {concepts.length > 0 && (
        <dl class="concepts">
          {concepts.map((concept) => (
            <div key={concept.id}>
              <dt>
                <span lang="de">{concept.label}</span>
                {hrefs && <SeeInGraph href={hrefs.concept(concept.id)} name={concept.label} />}
              </dt>
              <dd lang={concept.definition ? "de" : undefined}>{concept.definition ?? t("noDefinition")}</dd>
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
              <span lang="de">{norm.citation}{norm.title ? ` – ${norm.title}` : ""}</span>
              <span class="visually-hidden">{t("opensGii")}</span>
            </a>
          ) : (
            <span lang="de">
              {norm.citation}
              {norm.title ? ` – ${norm.title}` : ""}
            </span>
          )}{" "}
          <span class="muted">
            {norm.checkedAt ? t("sourceDate", { date: formatDate(norm.checkedAt) }) : t("sourceDateMissing")}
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
      <summary>{t("wording")}<span class="visually-hidden">{t("wordingOf", { citation: norm.citation })}</span></summary>
      <blockquote lang="de">{norm.quote}</blockquote>
    </details>
  );
}

/** A note that starts with one of these words cites a rule that limits or extends the relation instead of supporting it. */
const LIMITING_NOTE = /^(Ausnahme|Entsprechende Anwendung|Verlängerung): /;

/** Citations for the relation, with how far each can be trusted. */
export function RelationEvidence({ rel }: { rel: Pick<PackageRelation, "evidence" | "evidenceStatus"> }) {
  const cited = (rel.evidence ?? []).filter((e) => e.kind === "model_cited");
  const own = (rel.evidence ?? []).filter((e) => e.kind === "authored");
  const authored = own.filter((e) => !LIMITING_NOTE.test(e.note ?? ""));
  const limiting = own.filter((e) => LIMITING_NOTE.test(e.note ?? ""));
  const status = rel.evidenceStatus === "geprueft"
    ? t("checkedEvidence")
    : t("uncheckedEvidence");
  return (
    <>
      {authored.length > 0 && (
        <>
          <p class="sublabel">
            {t("authored")} <span class="muted">{t("statusSeparate")}</span>
          </p>
          <EvidenceList items={authored} />
        </>
      )}
      {limiting.length > 0 && (
        <>
          <p class="sublabel">
            {t("limiting")} <span class="muted">{t("limitingNoSupport")}</span>
          </p>
          <EvidenceList items={limiting} />
        </>
      )}
      {cited.length > 0 ? (
        <>
          <p class="sublabel">
            {t("cited")} <span class="muted">{t("noExpertReview")}</span>
          </p>
          <EvidenceList items={cited} />
        </>
      ) : (
        own.length === 0 && <p class="muted">{t("noCitation")}</p>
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
              <span lang="de">{item.fundstelle}</span>
              <span class="visually-hidden">{t("opensGii")}</span>
            </a>
          ) : (
            <span lang="de">{item.fundstelle}</span>
          )}{" "}
          <span class="muted">{item.quellenstand ? t("sourceDate", { date: formatDate(item.quellenstand) }) : t("sourceDateMissing")}</span>
          {item.note && <blockquote class="evidence-note" lang="de">{item.note}</blockquote>}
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
      {t("seeInGraph")}<span class="visually-hidden">: <span lang="de">{name}</span></span>
    </a>
  );
}
