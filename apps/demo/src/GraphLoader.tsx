import { useRef, useState } from "preact/hooks";
import { describeSource, loadGraphText, type GraphSource } from "./graphSource.js";

interface Props {
  source: GraphSource;
  onLoad: (next: GraphSource) => void;
  onReset: () => void;
  /** Short form for the bar above list and diagram. */
  compact?: boolean;
}

export function GraphLoader({ source, onLoad, onReset, compact = false }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [problems, setProblems] = useState<string[]>([]);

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
    <section class={compact ? "graph-loader compact" : "graph-loader"} aria-label="Angezeigter Graph">
      {!compact && <h2>Eigenen Graphen laden</h2>}
      <p class="graph-source" role="status">
        {describeSource(source)}
      </p>
      <div class="graph-actions">
        <label class="control file-control">
          Graph laden
          <input
            ref={input}
            type="file"
            accept=".json,application/json"
            class="visually-hidden"
            onChange={(event) => choose(event.currentTarget.files?.[0])}
          />
        </label>
        {source.kind !== "example" && (
          <button type="button" class="control" onClick={() => { setProblems([]); onReset(); }}>
            Beispiel wiederherstellen
          </button>
        )}
      </div>
      {!compact && (
        <p class="muted">
          Ein Graph-Paket (zum Beispiel ein Export aus dem eigenen Wissensstand) ersetzt das Beispiel; eine Fassung
          (Snapshot) wählt aus dem geladenen Graphen die Aussagen aus, die sie enthält. Die Datei bleibt in Ihrem
          Browser. Nichts wird hochgeladen.
        </p>
      )}
      {problems.length > 0 && (
        <div class="graph-problems" role="alert">
          <p>Die Datei wurde nicht geladen:</p>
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
