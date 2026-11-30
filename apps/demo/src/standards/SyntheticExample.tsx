// SPDX-License-Identifier: Apache-2.0
import { useState } from "preact/hooks";
import { PREDICATE_TO_SKOS } from "@mappingthelaw/term-links";
import { assessScenario, fixtureVersion, mappings, scenarios } from "../../../../fixtures/synthetic-standards/fixture.ts";
import { syntheticExperts } from "../../../../fixtures/synthetic-standards/personas.ts";
import files from "virtual:synthetic-standards";

const labels = {
  offen: "Offen",
  fachlich_bestaetigt: "Fachlich bestätigt",
  fachlich_abgelehnt: "Fachlich abgelehnt",
  korrektur_vorgeschlagen: "Korrektur vorgeschlagen",
  strittig: "Strittig",
};

export function SyntheticExample({ kind }: { kind: "mappings" | "provenance" }) {
  const [id, setId] = useState<string>(scenarios[0].id);
  const scenario = scenarios.find(entry => entry.id === id) ?? scenarios[0];
  const tally = assessScenario(scenario);
  return (
    <section aria-labelledby="synthetic-standards-heading">
      <h3 id="synthetic-standards-heading">Testbeispiel · Version {fixtureVersion}</h3>
      {kind === "provenance" ? <>
        <p>Der Graphausschnitt und alle fünf Prüfpersonen sind erfunden. Alle Prüfungen und Abstimmungen sind simuliert.</p>
        <label for="synthetic-scenario">Prüfszenario</label>{" "}
        <select id="synthetic-scenario" value={id} onChange={event => setId(event.currentTarget.value)}>
          {scenarios.map(entry => <option key={entry.id} value={entry.id}>{entry.label}</option>)}
        </select>
        <div aria-live="polite">
          <p><strong>Simulierter Fachstatus:</strong> {labels[tally.status]}</p>
          <p>Unterlagen einreichen → verweist auf → § 60 SGB I</p>
          {"scope" in scenario.relation && <p>{scenario.relation.scope}</p>}
          <ul>
            {scenario.votes.map(({ vote, order }) => {
              const stale = tally.stale.some(entry => entry.vote.id === vote.id);
              const hint = tally.hints.some(entry => entry.vote.id === vote.id);
              const superseded = scenario.votes.some(entry => entry.vote.expertId === vote.expertId && entry.order > order);
              return (
                <li key={vote.id}>
                  {syntheticExperts[vote.expertId]!.label} · {vote.choice}
                  {superseded ? " · ersetzt" : stale ? " · veraltet" : hint ? " · Hinweis" : ""}
                  {vote.citation && <> · {vote.citation.fundstelle} (Quellenstand {vote.citation.quellenstand})</>}
                </li>
              );
            })}
          </ul>
        </div>
        <p>Der PROV-O-Export enthält den gesamten simulierten Stimmenverlauf.</p>
        <p><a class="button secondary" download="synthetische-herkunft.ttl" href={`data:text/turtle;charset=utf-8,${encodeURIComponent(files.provenance)}`}>PROV-O herunterladen</a></p>
      </> : <>
        <ul>
          {mappings.links.map(link => (
            <li key={link.subjectId}>
              {link.subjectLabel} → {link.objectLabel} · <code>{PREDICATE_TO_SKOS[link.predicate]}</code>
              {link.reviewStatus === "reviewed" ? " · simuliert geprüft" : " · vorgeschlagen"}
            </li>
          ))}
        </ul>
        <p><a class="button secondary" download="synthetische-zuordnungen.tsv" href={`data:text/tab-separated-values;charset=utf-8,${encodeURIComponent(files.mappingsTsv)}`}>SSSOM herunterladen</a></p>
      </>}
    </section>
  );
}
