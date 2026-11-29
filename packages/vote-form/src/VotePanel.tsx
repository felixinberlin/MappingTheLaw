// SPDX-License-Identifier: Apache-2.0
// The form for one assessment. It only shows and collects: draft.ts builds and
// checks the vote. After the first try, problems follow the input and stand at
// their field. Nothing is sent or stored.
import type { PackageRelation } from "@mappingthelaw/core";
import { formatDate, predicateLabel, PREDICATES } from "@mappingthelaw/package-text";
import type { ComponentChildren } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { draftVote, EMPTY_FORM, PROBLEM_LABELS, STATEMENT_TEXT, type Choice, type DraftProblem, type VoteForm } from "./draft.js";
import { fieldOf, inFieldOrder, type Field } from "./fields.js";

type ShownChoice = Exclude<Choice, "enthalten">;
const CHOICES: { value: ShownChoice; label: string; hint: string; icon: string }[] = [
  { value: "zustimmen", label: "Stimmt so", hint: "Die Aussage trifft zu.", icon: "m3 8.5 3.2 3.2L13 5" },
  { value: "eingrenzen", label: "Stimmt nur eingeschränkt", hint: "Sie gilt nur unter Bedingungen. Mit Beleg.", icon: "M2.5 3.5h11L9.5 8.5v4l-3-1.5v-2.5z" },
  { value: "ablehnen", label: "Stimmt nicht", hint: "Die Aussage trifft nicht zu. Mit Beleg.", icon: "m4 4 8 8m0-8-8 8" },
  { value: "alternative", label: "Andere Beziehung", hint: "Die Begriffe hängen anders zusammen. Mit Beleg.", icon: "M3 5.5h9m-3-3 3 3-3 3M13 10.5H4m3-3-3 3 3 3" },
];

export const GUIDE_URL = "https://github.com/felixinberlin/MappingTheLaw/blob/main/docs/reviewer-guide.md";

function newVoteId(): string {
  const bytes = new Uint8Array(4);
  globalThis.crypto.getRandomValues(bytes);
  const random = [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
  const day = new Date().toISOString().slice(0, 10).replaceAll("-", "");
  return `vote-${day}-${random}`;
}

/** Moves the focus and brings the whole part into view; focus alone may show only its first line. */
function moveTo(element: HTMLElement | null) {
  element?.focus({ preventScroll: true });
  element?.scrollIntoView({ block: "start" });
}

function ChoiceIcon({ path }: { path: string }) {
  return (
    <svg class="vote-icon" width="22" height="22" viewBox="0 0 16 16" aria-hidden="true" fill="none"
      stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <path d={path} />
    </svg>
  );
}

interface Props {
  rel: PackageRelation;
  /** Prefix for element ids, unique per relation on the page. */
  idPrefix: string;
  /** Start with the form open, e.g. from a link that leads to it. */
  initiallyOpen?: boolean;
}

interface CreatedFile {
  name: string;
  text: string;
  form: VoteForm;
}

export function VotePanel({ rel, idPrefix, initiallyOpen = false }: Props) {
  const [open, setOpen] = useState(initiallyOpen);
  const opener = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);
  // Back to the button when the form closes; the form itself takes the focus when it opens.
  useEffect(() => {
    if (!open && wasOpen.current) opener.current?.focus();
    wasOpen.current = open;
  }, [open]);
  if (open) return <VoteFormView rel={rel} idPrefix={idPrefix} onClose={() => setOpen(false)} />;
  return (
    <div class="vote-open">
      <button ref={opener} type="button" class="vote-primary" aria-expanded="false" onClick={() => setOpen(true)}>
        Diese Verbindung einschätzen
      </button>
    </div>
  );
}

function VoteFormView({ rel, idPrefix, onClose }: { rel: PackageRelation; idPrefix: string; onClose: () => void }) {
  const [form, setForm] = useState<VoteForm>(EMPTY_FORM);
  const [tried, setTried] = useState(0);
  const [file, setFile] = useState<CreatedFile | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const summary = useRef<HTMLDivElement>(null);
  const result = useRef<HTMLDivElement>(null);
  useEffect(() => moveTo(heading.current), []);
  useEffect(() => { if (tried > 0) moveTo((file ? result : summary).current); }, [tried]);

  const checked = tried > 0 && !file ? draftVote(form, rel, "check") : null;
  const problems: DraftProblem[] = checked && !checked.ok ? inFieldOrder(checked.problems, form) : [];
  const id = (name: string) => `${idPrefix}-${name}`;
  const of = (field: Field) => problems.filter((p) => fieldOf(p, form) === field);
  /** Connects a field with its problems for assistive technology. */
  const described = (field: Field) => (of(field).length > 0 ? { "aria-invalid": true as const, "aria-describedby": id(`${field}-error`) } : {});
  const set = <K extends keyof VoteForm>(key: K, value: VoteForm[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setFile(null);
  };
  const objection = form.choice === "ablehnen" || form.choice === "eingrenzen" || form.choice === "alternative";

  const submit = (event: Event) => {
    event.preventDefault();
    const drafted = draftVote(form, rel, newVoteId());
    setFile(drafted.ok ? { name: `${drafted.vote.id}.json`, text: `${JSON.stringify(drafted.vote, null, 2)}\n`, form } : null);
    setTried((n) => n + 1);
  };

  const errors = (field: Field) => {
    const own = of(field);
    return own.length > 0 ? <p class="vote-error" id={id(`${field}-error`)}>{own.map((p) => PROBLEM_LABELS[p]).join(" ")}</p> : null;
  };

  return (
    <form class="vote-form" id={id("form")} aria-labelledby={id("title")} onSubmit={submit} noValidate>
      <div class="vote-head">
        <h4 id={id("title")} ref={heading} tabIndex={-1}>Ihre Einschätzung</h4>
        <span class="vote-trial">Zum Ausprobieren</span>
      </div>
      <p class="vote-intro">
        Echte Stimmen nimmt das Projekt noch nicht an. Es wird nichts gesendet; am Ende entsteht eine Datei auf Ihrem
        Gerät.{" "}
        <a href={GUIDE_URL} target="_blank" rel="noopener noreferrer">
          Leitfaden: eine Verbindung prüfen (GitHub, neuer Tab)
        </a>
      </p>

      {problems.length > 0 && (
        <div class="vote-summary" ref={summary} tabIndex={-1}>
          <p>{problems.length === 1 ? "Eine Angabe fehlt noch oder passt nicht:" : `${problems.length} Angaben fehlen noch oder passen nicht:`}</p>
          <ul>
            {problems.map((p) => (
              <li key={p}>
                <a href={`#${id(fieldOf(p, form))}`} onClick={(e) => {
                  // The address belongs to the page or the graph, so only the focus moves.
                  e.preventDefault();
                  document.getElementById(id(fieldOf(p, form)))?.focus();
                }}>
                  {PROBLEM_LABELS[p]}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}

      <fieldset class="vote-choices" {...described("choice")}>
        <legend>Was meinen Sie zu dieser Aussage?</legend>
        <div class="vote-cards">
          {CHOICES.map((choice, index) => (
            <label key={choice.value} class={`vote-card vote-card-${choice.value}`}>
              <input type="radio" id={index === 0 ? id("choice") : undefined} name={id("choice")} value={choice.value}
                checked={form.choice === choice.value} onChange={() => set("choice", choice.value)} />
              <ChoiceIcon path={choice.icon} />
              <span class="vote-card-text">
                <strong>{choice.label}</strong>
                <span class="muted">{choice.hint}</span>
              </span>
            </label>
          ))}
        </div>
        {errors("choice")}
      </fieldset>

      {form.choice === "eingrenzen" && (
        <div class="vote-field">
          <label for={id("scope")}>Wofür gilt die Aussage nur? <Required /></label>
          <textarea id={id("scope")} rows={2} value={form.scopeNote} {...described("scope")}
            onInput={(e) => set("scopeNote", e.currentTarget.value)} />
          {errors("scope")}
        </div>
      )}

      {form.choice === "alternative" && (
        <div class="vote-field">
          <label for={id("predicate")}>Welche Beziehung stimmt stattdessen? <Required /></label>
          <select id={id("predicate")} value={form.alternativePredicate} {...described("predicate")}
            onChange={(e) => set("alternativePredicate", e.currentTarget.value)}>
            <option value="">bitte wählen</option>
            {Object.keys(PREDICATES).filter((p) => p !== rel.p).map((p) => (
              <option key={p} value={p}>{predicateLabel(p)}</option>
            ))}
          </select>
          {errors("predicate")}
        </div>
      )}

      <div class="vote-citation">
        <div class="vote-field">
          <label for={id("fundstelle")}>Fundstelle {objection ? <Required /> : <Optional />}</label>
          <input id={id("fundstelle")} type="text" placeholder="§ 66 Abs. 3 SGB I" value={form.fundstelle} {...described("fundstelle")}
            onInput={(e) => set("fundstelle", e.currentTarget.value)} />
          {errors("fundstelle")}
        </div>
        <div class="vote-field">
          <label for={id("quellenstand")}>Quellenstand {objection ? <Required /> : <Optional />}</label>
          <input id={id("quellenstand")} type="date" value={form.quellenstand} {...described("quellenstand")}
            onInput={(e) => set("quellenstand", e.currentTarget.value)} />
          {errors("quellenstand")}
        </div>
      </div>

      <div class="vote-field">
        <label for={id("comment")}>Anmerkung <Optional>optional, keine Angaben aus Einzelfällen</Optional></label>
        <textarea id={id("comment")} rows={2} value={form.comment} {...described("comment")}
          onInput={(e) => set("comment", e.currentTarget.value)} />
        {errors("comment")}
      </div>

      <div class="vote-citation">
        <div class="vote-field">
          <label for={id("expert")}>Pseudonym <Required /></label>
          <input id={id("expert")} type="text" placeholder="exp-test" value={form.expertId} autoComplete="off" {...described("expert")}
            onInput={(e) => set("expertId", e.currentTarget.value)} />
          {errors("expert")}
        </div>
        <div class="vote-field">
          <label for={id("confidence")}>Sicherheit <Optional /></label>
          <select id={id("confidence")} value={form.confidence} onChange={(e) => set("confidence", e.currentTarget.value as VoteForm["confidence"])}>
            <option value="">keine Angabe</option>
            <option value="hoch">hoch</option>
            <option value="mittel">mittel</option>
            <option value="niedrig">niedrig</option>
          </select>
        </div>
      </div>

      <div class="vote-field">
        <label class="vote-statement">
          <input id={id("statement")} type="checkbox" checked={form.statementAccepted} {...described("statement")}
            onChange={(e) => set("statementAccepted", e.currentTarget.checked)} />
          <span>{STATEMENT_TEXT}</span>
        </label>
        {errors("statement")}
      </div>

      <div class="vote-actions">
        <button type="submit" class="vote-primary">Stimme erzeugen</button>
        <button type="button" class="vote-secondary" onClick={onClose}>Nicht mein Fachgebiet</button>
      </div>

      {file && <VoteResult file={file} panel={result} />}
    </form>
  );
}

const Required = () => <span class="vote-hint">Pflicht</span>;
const Optional = ({ children = "optional" }: { children?: ComponentChildren }) => <span class="vote-hint">{children}</span>;

function VoteResult({ file, panel }: { file: CreatedFile; panel: { current: HTMLDivElement | null } }) {
  const { form } = file;
  const rows: [string, string][] = [
    ["Einschätzung", CHOICES.find((c) => c.value === form.choice)?.label ?? ""],
    ["Gilt nur", form.choice === "eingrenzen" ? form.scopeNote : ""],
    ["Stattdessen", form.choice === "alternative" ? predicateLabel(form.alternativePredicate) : ""],
    ["Beleg", form.fundstelle && `${form.fundstelle}${form.quellenstand ? `, Stand ${formatDate(form.quellenstand)}` : ""}`],
    ["Anmerkung", form.comment],
    ["Sicherheit", form.confidence],
    ["Pseudonym", form.expertId],
  ];
  const download = () => {
    const url = URL.createObjectURL(new Blob([file.text], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = file.name;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return (
    <div class="vote-file" ref={panel} tabIndex={-1}>
      <h5>Ihre Datei ist fertig</h5>
      <dl class="vote-recap">
        {rows.filter(([, value]) => value.trim()).map(([label, value]) => (
          <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
        ))}
      </dl>
      <button type="button" class="vote-primary" onClick={download}>Datei herunterladen</button>
      <p>
        Nichts wurde gesendet oder gespeichert. Die Datei zeigt, wie eine Stimme aussieht. Der vertrauliche Weg zur
        Übergabe und der geprüfte Einwilligungstext fehlen noch; bitte reichen Sie sie nicht öffentlich ein.
      </p>
      <details>
        <summary>Inhalt von <strong>{file.name}</strong></summary>
        <pre class="vote-preview">{file.text}</pre>
      </details>
    </div>
  );
}
