// SPDX-License-Identifier: Apache-2.0
// The article about the relation types: what each one means, why the graph has it, and how often it occurs.
import { useEffect } from "preact/hooks";
import stats from "virtual:relation-stats";
import { dataLang, isEnglish, pick } from "@mappingthelaw/explorer/language";
import { predicateInfo, type KnownPredicate } from "@mappingthelaw/package-text";
import { EXAMPLES, keyOf, STORY, type RelationKey } from "./examples.js";
import { relationTypeHash } from "./routes.js";
import type { TypeStats } from "./stats.js";
import { GROUPS, STORY_TEXTS, TYPE_TEXTS, type TypeGroup } from "./texts.js";
import "./relations.css";

const locale = pick("de-DE", "en-GB");
const number = new Intl.NumberFormat(locale);
const percent = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 1 });
const share = (part: number, whole: number) => percent.format(whole === 0 ? 0 : part / whole);
const statsOf = (type: KnownPredicate) => stats.types.find((entry) => entry.type === type)!;
const sectionId = (type: string) => `art-${type}`;
const relations = (count: number) => (count === 1 ? pick("Verbindung", "relation") : pick("Verbindungen", "relations"));

function Example({ relation, explorerUrl }: { relation: RelationKey; explorerUrl: string }) {
  const example = stats.examples[keyOf(relation)]!;
  return (
    <a href={`${explorerUrl}#relation=${encodeURIComponent(example.id)}`}>
      <span lang={dataLang}>{example.subject}</span>{" "}
      <span class="predicate">{predicateInfo(example.type)!.short}</span>{" "}
      <span lang={dataLang}>{example.object}</span>
    </a>
  );
}

function Overview() {
  const most = Math.max(...stats.types.map((entry) => entry.count));
  return (
    <div class="relation-table" role="region" aria-labelledby="relation-counts" tabIndex={0}>
      <table>
        <caption id="relation-counts">{pick(`Verbindungen je Art, Release ${stats.release}`, `Relations per type, release ${stats.release}`)}</caption>
        <thead>
          <tr>
            <th scope="col">{pick("Beziehungsart", "Relation type")}</th>
            <th scope="col">{pick("Anzahl", "Count")}</th>
            <th scope="col" class="number">{pick("Anteil", "Share")}</th>
            <th scope="col" class="number">{pick(`In ${stats.firstRelease}`, `In ${stats.firstRelease}`)}</th>
          </tr>
        </thead>
        <tbody>
          {stats.types.map((entry) => (
            <tr key={entry.type}>
              <th scope="row"><a href={relationTypeHash(entry.type)}>{predicateInfo(entry.type)!.short}</a></th>
              <td class="relation-bar">
                {entry.count > 0 && <span aria-hidden="true" style={{ width: `${(entry.count / most) * 100}%` }} />}
                <b>{number.format(entry.count)}</b>
              </td>
              <td class="number">{share(entry.count, stats.relations)}</td>
              <td class="number">{number.format(entry.first)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row">{pick("Zusammen", "Total")}</th>
            <td><b>{number.format(stats.relations)}</b></td>
            <td class="number">{share(stats.relations, stats.relations)}</td>
            <td class="number">{number.format(stats.firstTotal)}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

function Periods({ entry }: { entry: TypeStats }) {
  const parts = [
    [entry.periods.atemporal, pick("ohne zeitliche Grenze", "without a time limit")],
    [entry.periods.open_ended, pick("seit einem Stichtag", "since a set date")],
    [entry.periods.bounded, pick("nur für einen Zeitraum", "for a set period only")],
    [entry.periods.unspecified, pick("Zeitraum nicht festgehalten", "period not recorded")],
  ] as const;
  return <>{parts.filter(([count]) => count > 0).map(([count, label]) => `${number.format(count)} ${label}`).join(" · ")}</>;
}

function TypeSection({ type, explorerUrl }: { type: KnownPredicate; explorerUrl: string }) {
  const [info, text, entry] = [predicateInfo(type)!, TYPE_TEXTS[type], statsOf(type)];
  const examples = EXAMPLES.filter(([, exampleType]) => exampleType === type);
  return (
    <section class="relation-type" aria-labelledby={sectionId(type)}>
      <h3 id={sectionId(type)} tabIndex={-1}>
        {info.short} <span class="relation-count">{number.format(entry.count)}</span>
      </h3>
      <p class="relation-question">{text.question}</p>
      <p>{info.description}</p>
      {text.why.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
      {type === "related_to" && (
        <p>
          {pick(`Lose Verbindungen sind ein Anfang. In Release ${stats.firstRelease} gab es ${number.format(stats.loose.total)}. Davon haben ${number.format(stats.loose.sharpened)} heute eine genauere Art, ${number.format(stats.loose.kept)} sind lose geblieben und ${number.format(stats.loose.dropped)} sind weggefallen.`,
            `Loose relations are a beginning. Release ${stats.firstRelease} had ${number.format(stats.loose.total)}. Of these, ${number.format(stats.loose.sharpened)} now have a more precise type, ${number.format(stats.loose.kept)} have stayed loose and ${number.format(stats.loose.dropped)} are gone.`)}
        </p>
      )}
      <p class="relation-picture">{text.picture}</p>
      {examples.length > 0 && (
        <>
          <h4>{examples.length === 1 ? pick("Beispiel", "Example") : pick("Beispiele", "Examples")}</h4>
          <ul class="relation-examples">
            {examples.map((relation) => <li key={keyOf(relation)}><Example relation={relation} explorerUrl={explorerUrl} /></li>)}
          </ul>
        </>
      )}
      {entry.count === 0 ? (
        <p class="muted">{pick(`In Release ${stats.release} gibt es noch keine Verbindung dieser Art. Sie ist für Daten vorgesehen, die Formulare beschreiben.`,
          `Release ${stats.release} has no relation of this type yet. It is meant for data that describes forms.`)}</p>
      ) : (
        <>
          <dl class="relation-facts">
            <div>
              <dt>{pick("Geltung", "Validity")}</dt>
              <dd><Periods entry={entry} /></dd>
            </div>
            <div>
              <dt>{pick("Mit Zitat belegt", "Backed by a quotation")}</dt>
              <dd>{pick(`${number.format(entry.quoted)} von ${number.format(entry.count)}`, `${number.format(entry.quoted)} of ${number.format(entry.count)}`)}</dd>
            </div>
            <div>
              <dt>{pick("Modelle uneinig", "Models disagree")}</dt>
              <dd>{pick(`bei ${number.format(entry.disputed)} von ${number.format(entry.count)}`, `on ${number.format(entry.disputed)} of ${number.format(entry.count)}`)}</dd>
            </div>
            {entry.top && (
              <div>
                <dt>{pick("Am häufigsten dabei", "Appears most often")}</dt>
                <dd><a href={`${explorerUrl}${entry.top.hash}`} lang={dataLang}>{entry.top.label}</a> ({number.format(entry.top.count)})</dd>
              </div>
            )}
          </dl>
          <p>
            <a href={`${explorerUrl}#type=${type}`}>
              {pick(`${number.format(entry.count)} ${relations(entry.count)} „${info.short}“ im Graphen ansehen`, `See ${number.format(entry.count)} ${relations(entry.count)} “${info.short}” in the graph`)}
            </a>
          </p>
        </>
      )}
    </section>
  );
}

function Group({ group, explorerUrl }: { group: TypeGroup; explorerUrl: string }) {
  const count = group.types.reduce((sum, type) => sum + statsOf(type).count, 0);
  return (
    <section aria-labelledby={`gruppe-${group.id}`}>
      <h2 id={`gruppe-${group.id}`}>{group.title}</h2>
      <p>{group.text} <span class="muted">{number.format(count)} {relations(count)}, {share(count, stats.relations)}.</span></p>
      {group.types.map((type) => <TypeSection key={type} type={type} explorerUrl={explorerUrl} />)}
    </section>
  );
}

export function RelationsPage({ type, explorerUrl = "./explorer/" }: { type?: KnownPredicate; explorerUrl?: string }) {
  useEffect(() => {
    if (!type) return;
    const heading = document.getElementById(sectionId(type));
    heading?.scrollIntoView();
    heading?.focus({ preventScroll: true });
  }, [type]);
  return (
    <>
      <h1 tabIndex={-1}>{pick("Was die Verbindungen bedeuten", "What the relations mean")}</h1>
      <p class="lead">{pick("Ein Graph besteht aus Punkten und Linien. Die Punkte sind Begriffe und Normen. Dieser Artikel handelt von den Linien.",
        "A graph is made of points and lines. The points are terms and provisions. This article is about the lines.")}</p>
      <p>
        {pick(`Release ${stats.release} verbindet ${number.format(stats.concepts)} Begriffe und ${number.format(stats.norms)} Normen mit ${number.format(stats.relations)} Linien. Jede Linie ist ein kleiner Satz: Dieses `,
          `Release ${stats.release} links ${number.format(stats.concepts)} terms and ${number.format(stats.norms)} provisions with ${number.format(stats.relations)} lines. Each line is a small sentence: this `)}
        <em>{pick("setzt voraus", "requires")}</em>{pick(", jenes ", ", that ")}<em>{pick("kann auslösen", "can trigger")}</em>.{" "}
        {pick("Das Verb in der Mitte ist die Beziehungsart. Sie macht aus „hat irgendwie miteinander zu tun“ eine Aussage, die man prüfen und der man widersprechen kann.",
          "The verb in the middle is the relation type. It turns “has something to do with” into a statement you can check and object to.")}
      </p>
      {isEnglish && <p>The terms and provisions in the examples stay in German, as in the law.</p>}
      <p class="note">
        {pick(`Bisher haben nur Sprachmodelle die Verbindungen erarbeitet und bewertet. Bei ${number.format(stats.open)} von ${number.format(stats.relations)} steht das Urteil von Fachleuten noch aus.`,
          `So far only language models have drawn up and assessed the relations. For ${number.format(stats.open)} of ${number.format(stats.relations)}, the verdict of experts is still open.`)}
      </p>

      <section aria-labelledby="relation-story">
        <h2 id="relation-story">{pick("Ein versäumter Termin in sieben Linien", "A missed appointment in seven lines")}</h2>
        <p>{pick("Jemand hat einen Termin beim Jobcenter verpasst. Was hängt daran? Diese sieben Verbindungen stehen so im Graphen:",
          "Someone has missed an appointment at the Jobcenter. What hangs on it? These seven relations are in the graph as shown:")}</p>
        <ol class="steps relation-story">
          {STORY.map((relation, index) => (
            <li key={keyOf(relation)}>
              <strong><Example relation={relation} explorerUrl={explorerUrl} /></strong>
              <span>{STORY_TEXTS[index]}</span>
              <small class="muted">{pick("Beleg:", "Source:")} <span lang={dataLang}>{stats.examples[keyOf(relation)]!.citation}</span></small>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="relation-numbers">
        <h2 id="relation-numbers">{pick("Alle Arten auf einen Blick", "All types at a glance")}</h2>
        <Overview />
        <p>{pick("Eine häufige Art ist nicht wichtiger als eine seltene. Die Zahlen zeigen auch, wonach bisher gesucht wurde.",
          "A frequent type is not more important than a rare one. The numbers also show what has been looked for so far.")}</p>
      </section>

      {GROUPS.map((group) => <Group key={group.id} group={group} explorerUrl={explorerUrl} />)}

      <section aria-labelledby="relation-reading">
        <h2 id="relation-reading">{pick("Wie die Zahlen zu lesen sind", "How to read the numbers")}</h2>
        <dl class="legend">
          <div>
            <dt>{pick("Geltung", "Validity")}</dt>
            <dd>{pick("Manche Verbindungen gelten erst seit einer Reform, andere nur für eine Übergangszeit. „Ohne zeitliche Grenze“ heißt: In den Daten steht keine, nicht, dass es nie eine geben wird.",
              "Some relations have applied only since a reform, others only for a transitional period. “Without a time limit” means that the data names none, not that there will never be one.")}</dd>
          </div>
          <div>
            <dt>{pick("Mit Zitat belegt", "Backed by a quotation")}</dt>
            <dd>{pick(`Bei ${number.format(stats.quoted)} von ${number.format(stats.relations)} Verbindungen steht mindestens eine Quelle im Wortlaut dabei. Ein Zitat zeigt, worauf sich die Aussage stützt. Ob sie daraus folgt, prüfen Menschen.`,
              `For ${number.format(stats.quoted)} of ${number.format(stats.relations)} relations, at least one source is quoted word for word. A quotation shows what the statement rests on. Whether it follows from it is for people to check.`)}</dd>
          </div>
          <div>
            <dt>{pick("Modelle uneinig", "Models disagree")}</dt>
            <dd>{pick(`Bei ${number.format(stats.disputed)} Verbindungen hat mindestens ein Sprachmodell nicht zugestimmt. Diese Stellen lohnen sich für Fachleute zuerst. Auch wo alle Modelle zustimmen, ist noch nichts fachlich bestätigt.`,
              `On ${number.format(stats.disputed)} relations at least one language model did not agree. These are the places for experts to look at first. Even where all models agree, nothing has been confirmed by experts yet.`)}</dd>
          </div>
          <div>
            <dt>{pick("Keine Schlussfolgerungen", "No conclusions")}</dt>
            <dd>{pick("Der Graph rechnet nicht weiter. Führt eine Linie von A nach B und eine von B nach C, behauptet er nichts über A und C.",
              "The graph does not reason on. If one line leads from A to B and another from B to C, it claims nothing about A and C.")}</dd>
          </div>
        </dl>
      </section>

      <p class="cta start-actions">
        <a class="button" href={explorerUrl}>{pick("Graph ansehen", "See the graph")}</a>
        <a class="button secondary" href="#paket">{pick("Verbindungen als Liste lesen", "Read relations as a list")}</a>
      </p>
      <p class="next">{pick("Eine Verbindung stimmt nicht, oder eine andere Art passt besser? Genau dafür ist die Prüfung durch Fachleute gedacht.",
        "A relation is wrong, or another type fits better? That is exactly what the expert review is for.")}</p>
    </>
  );
}
