// SPDX-License-Identifier: Apache-2.0
import { useRef, useState } from "preact/hooks";
import { t } from "./text.js";
import { describeSource, loadGraphText, type GraphSource } from "./graphSource.js";

/** A published release the application can open. */
export interface ReleaseOption {
  version: string;
  load: () => Promise<GraphSource>;
}

export interface GraphLoaderProps {
  release: ReleaseOption;
  source: GraphSource;
  onLoad: (next: GraphSource) => void;
  /** Back to the example; without it the button is left out. */
  onReset?: () => void;
  /** Short form for the bar above list and diagram. */
  compact?: boolean;
}

export function GraphLoader({ release, source, onLoad, onReset, compact = false }: GraphLoaderProps) {
  const input = useRef<HTMLInputElement>(null);
  const [problems, setProblems] = useState<string[]>([]);
  const [loadingRelease, setLoadingRelease] = useState(false);

  const openRelease = async () => {
    setLoadingRelease(true);
    try {
      onLoad(await release.load());
      setProblems([]);
    } catch (error) {
      setProblems([t("releaseFailed", { error: error instanceof Error ? error.message : String(error) })]);
    } finally {
      setLoadingRelease(false);
    }
  };

  const choose = async (file: File | undefined) => {
    if (!file) return;
    const result = loadGraphText(await file.text(), file.name, source);
    if (result.ok) {
      setProblems([]);
      onLoad(result.source);
    } else {
      setProblems(result.problems);
    }
    if (input.current) input.current.value = "";
  };

  return (
    <section class={compact ? "graph-loader compact" : "graph-loader"} aria-label={t("region")}>
      {!compact && <h2>{t("heading")}</h2>}
      <p class="graph-source" role="status">
        {describeSource(source)}
      </p>
      <div class="graph-actions">
        <label class="control file-control">
          {t("load")}
          <input
            ref={input}
            type="file"
            accept=".json,application/json"
            class="visually-hidden"
            onChange={(event) => choose(event.currentTarget.files?.[0])}
          />
        </label>
        {source.kind !== "release" && (
          <button type="button" class="control" onClick={openRelease} disabled={loadingRelease}>
            {loadingRelease ? t("loading") : t("loadRelease", { version: release.version })}
          </button>
        )}
        {onReset && source.kind !== "example" && (
          <button type="button" class="control" onClick={() => { setProblems([]); onReset(); }}>
            {t("reset")}
          </button>
        )}
      </div>
      {!compact && (
        <p class="muted">
          {t("explain")}
        </p>
      )}
      {problems.length > 0 && (
        <div class="graph-problems" role="alert">
          <p>{t("notLoaded")}</p>
          <ul>
            {problems.map((problem) => (
              <li key={problem}>{problem}</li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
