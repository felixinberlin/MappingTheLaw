// SPDX-License-Identifier: Apache-2.0
import { useState } from "preact/hooks";
import { predicateLabel } from "@mappingthelaw/package-text";
import { PREDICATES } from "@mappingthelaw/package-text";
import type { PackageRelation } from "@mappingthelaw/core";
import { draftVote, EMPTY_FORM, PROBLEM_LABELS, STATEMENT_TEXT, type Choice, type DraftProblem, type VoteForm } from "./draft.js";

const CHOICES: { value: Choice; label: string; hint: string }[] = [
  { value: "zustimmen", label: "Stimmt so", hint: "" },
  { value: "eingrenzen", label: "Stimmt nur eingeschränkt", hint: "Eingrenzung, Fundstelle und Quellenstand nötig" },
  { value: "ablehnen", label: "Stimmt nicht", hint: "Fundstelle und Quellenstand nötig" },
  { value: "alternative", label: "Andere Beziehung", hint: "Beziehung, Fundstelle und Quellenstand nötig" },
];

export const GUIDE_URL = "https://github.com/felixinberlin/MappingTheLaw/blob/main/docs/reviewer-guide.md";

function newVoteId(): string {
  const bytes = new Uint8Array(4);
  globalThis.crypto.getRandomValues(bytes);
  const random = [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
  const day = new Date().toISOString().slice(0, 10).replaceAll("-", "");
  return `vote-${day}-${random}`;
}

interface Props {
  rel: PackageRelation;
  /** Prefix for element ids, unique per relation on the page. */
  idPrefix: string;
  /** Start with the form open (used by tests). */
  initiallyOpen?: boolean;
}

export function VotePanel({ rel, idPrefix, initiallyOpen = false }: Props) {
  const [open, setOpen] = useState(initiallyOpen);
  const [form, setForm] = useState<VoteForm>(EMPTY_FORM);
  const [problems, setProblems] = useState<DraftProblem[]>([]);
  const [file, setFile] = useState<{ name: string; text: string } | null>(null);
  const set = <K extends keyof VoteForm>(key: K, value: VoteForm[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setFile(null);
  };
  const id = (name: string) => `${idPrefix}-${name}`;
  const needsCitation = form.choice === "ablehnen" || form.choice === "eingrenzen" || form.choice === "alternative";

  const close = () => {
    setOpen(false);
    setForm(EMPTY_FORM);
    setProblems([]);
    setFile(null);
  };

  const submit = (event: Event) => {
    event.preventDefault();
    const result = draftVote(form, rel, newVoteId());
    if (!result.ok) {
      setProblems(result.problems);
      setFile(null);
      return;
    }
    setProblems([]);
    setFile({ name: `${result.vote.id}.json`, text: `${JSON.stringify(result.vote, null, 2)}\n` });
  };

  const download = () => {
    if (!file) return;
    const url = URL.createObjectURL(new Blob([file.text], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = file.name;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  if (!open) {
    return (
      <p class="vote-open">
        <button type="button" class="control" aria-expanded="false" aria-controls={id("form")} onClick={() => setOpen(true)}>
          Diese Verbindung einschätzen
        </button>
      </p>
    );
  }

  return (
    <form class="vote-form" id={id("form")} onSubmit={submit} noValidate>
      <h4>Ihre Einschätzung</h4>
      <p class="muted">
        Zum Ausprobieren: Echte Stimmen nimmt das Projekt noch nicht an. Es wird nichts gesendet; am Ende entsteht eine
        Datei auf Ihrem Gerät.
      </p>
      <p>
        <a href={GUIDE_URL} target="_blank" rel="noopener noreferrer">
          Leitfaden: eine Verbindung prüfen (GitHub, neuer Tab)
        </a>
      </p>

      <label for={id("expert")}>Pseudonym</label>
      <input id={id("expert")} type="text" placeholder="exp-…" value={form.expertId} autoComplete="off"
        onInput={(e) => set("expertId", e.currentTarget.value)} />

      <fieldset>
        <legend>Die Verbindung …</legend>
        {CHOICES.map((choice) => (
          <label key={choice.value} class="vote-choice">
            <input type="radio" name={id("choice")} value={choice.value} checked={form.choice === choice.value}
              onChange={() => set("choice", choice.value)} />
            {choice.label}
            {choice.hint && <span class="muted"> · {choice.hint}</span>}
          </label>
        ))}
      </fieldset>

      {form.choice === "eingrenzen" && (
        <>
          <label for={id("scope")}>Wofür gilt die Verbindung nur?</label>
          <textarea id={id("scope")} rows={2} value={form.scopeNote} onInput={(e) => set("scopeNote", e.currentTarget.value)} />
        </>
      )}

      {form.choice === "alternative" && (
        <>
          <label for={id("predicate")}>Welche Beziehung stimmt stattdessen?</label>
          <select id={id("predicate")} value={form.alternativePredicate} onChange={(e) => set("alternativePredicate", e.currentTarget.value)}>
            <option value="">bitte wählen</option>
            {Object.keys(PREDICATES).filter((p) => p !== rel.p).map((p) => (
              <option key={p} value={p}>{predicateLabel(p)}</option>
            ))}
          </select>
        </>
      )}

      <div class="vote-citation">
        <div>
          <label for={id("fundstelle")}>Fundstelle{needsCitation ? " *" : " (optional)"}</label>
          <input id={id("fundstelle")} type="text" placeholder="§ 66 Abs. 3 SGB I" value={form.fundstelle}
            onInput={(e) => set("fundstelle", e.currentTarget.value)} />
        </div>
        <div>
          <label for={id("quellenstand")}>Quellenstand{needsCitation ? " *" : ""}</label>
          <input id={id("quellenstand")} type="date" value={form.quellenstand} onInput={(e) => set("quellenstand", e.currentTarget.value)} />
        </div>
      </div>

      <label for={id("comment")}>Anmerkung (optional, keine Angaben aus Einzelfällen)</label>
      <textarea id={id("comment")} rows={2} value={form.comment} onInput={(e) => set("comment", e.currentTarget.value)} />

      <label for={id("confidence")}>Sicherheit (optional)</label>
      <select id={id("confidence")} value={form.confidence} onChange={(e) => set("confidence", e.currentTarget.value as VoteForm["confidence"])}>
        <option value="">keine Angabe</option>
        <option value="hoch">hoch</option>
        <option value="mittel">mittel</option>
        <option value="niedrig">niedrig</option>
      </select>

      <label class="vote-statement">
        <input type="checkbox" checked={form.statementAccepted} onChange={(e) => set("statementAccepted", e.currentTarget.checked)} />
        <span>{STATEMENT_TEXT}</span>
      </label>

      {problems.length > 0 && (
        <div class="graph-problems" role="alert">
          <p>Die Stimme ist noch nicht vollständig:</p>
          <ul>
            {problems.map((p) => <li key={p}>{PROBLEM_LABELS[p]}</li>)}
          </ul>
        </div>
      )}

      <div class="graph-actions">
        <button type="submit" class="control">Stimme erzeugen</button>
        <button type="button" class="control" onClick={close}>Nicht mein Fachgebiet</button>
      </div>

      {file && (
        <div class="vote-file" role="status">
          <p>
            Datei <strong>{file.name}</strong> erzeugt. Nichts wurde gesendet oder gespeichert. Die Datei zeigt, wie eine Stimme
            aussieht. Der vertrauliche Weg zur Übergabe und der geprüfte Einwilligungstext fehlen noch; bitte reichen Sie
            sie nicht öffentlich ein.
          </p>
          <button type="button" class="control" onClick={download}>Datei herunterladen</button>
          <pre class="vote-preview">{file.text}</pre>
        </div>
      )}
    </form>
  );
}
