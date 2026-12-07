import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import { formatDate } from "@mappingthelaw/package-text";
import { pick } from "@mappingthelaw/explorer/language";
import type { Sample } from "../sample/types.js";
import { diagramCaption, diagramTitle } from "./caption.js";
import { COLORS, DiagramSvg } from "./DiagramSvg.js";
import { growthOrder, layoutDiagram, visibleAt } from "./layout.js";

const PLAY_INTERVAL_MS = 700;

interface Props {
  sample: Sample;
  /** Growth step shown first; defaults to the whole graph. */
  initialStep?: number;
}

/** Above this many lines the column layout gets too dense to read; the list is the better view. */
export const DIAGRAM_LIMIT = 150;

export function DiagramView(props: Props) {
  const size = props.sample.relations.length + props.sample.normLinks.length;
  const [showAnyway, setShowAnyway] = useState(false);
  if (size > DIAGRAM_LIMIT && !showAnyway) {
    return (
      <>
        <p class="back">
          <a href="#paket">{pick("← Als Liste ansehen", "← See as a list")}</a>
        </p>
        <h1 tabIndex={-1}>{pick(`Diagramm „${props.sample.package}“`, `Diagram “${props.sample.package}”`)}</h1>
        <div class="note" role="status">
          <p>
            {pick(`Dieser Graph hat ${size} Verbindungen und Zuordnungen. Ab ${DIAGRAM_LIMIT} wird das Diagramm sehr dicht und schwer lesbar; die Liste ist dafür die bessere Ansicht.`,
              `This graph has ${size} relations and links. From ${DIAGRAM_LIMIT} on, the diagram gets very dense and hard to read; the list is the better view for it.`)}
          </p>
          <button type="button" class="control" onClick={() => setShowAnyway(true)}>
            {pick("Trotzdem anzeigen", "Show anyway")}
          </button>
        </div>
      </>
    );
  }
  return <DiagramCanvas {...props} />;
}

function DiagramCanvas({ sample, initialStep }: Props) {
  const diagram = useMemo(() => layoutDiagram(sample), [sample]);
  const order = useMemo(() => growthOrder(diagram), [diagram]);
  const total = order.edges.length;
  const [step, setStep] = useState(() => clamp(initialStep ?? total, total));
  const [playing, setPlaying] = useState(false);
  const [fit, setFit] = useState(true);
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!playing) return;
    if (step >= total) {
      setPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => setStep((s) => Math.min(total, s + 1)), PLAY_INTERVAL_MS);
    return () => window.clearTimeout(timer);
  }, [playing, step, total]);

  const visible = visibleAt(diagram, order, step);
  const latest = step > 0 ? order.edges[step - 1]! : null;
  const title = diagramTitle(sample);
  const caption = diagramCaption(sample, step, total);

  const go = (next: number) => {
    setPlaying(false);
    setStep(clamp(next, total));
  };

  const togglePlay = () => {
    if (playing) {
      setPlaying(false);
      return;
    }
    if (step >= total) setStep(0);
    setPlaying(true);
  };

  const download = () => {
    const svg = svgRef.current;
    if (!svg) return;
    const blob = new Blob([`<?xml version="1.0" encoding="UTF-8"?>\n${svg.outerHTML}`], { type: "image/svg+xml" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `mapping-the-law-mitwirkung-schritt-${String(step).padStart(2, "0")}.svg`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <>
      <p class="back">
        <a href="#paket">{pick("← Als Liste ansehen", "← See as a list")}</a>
      </p>
      <h1 tabIndex={-1}>{pick(`Diagramm „${sample.package}“`, `Diagram “${sample.package}”`)}</h1>
      <p class="lead">
        {sample.scope} · {pick("Datenstand", "data as of")} {formatDate(sample.knownAt)}
      </p>
      <p class="note">
        {pick("Das Diagramm wird aus denselben Daten erzeugt wie die Liste: jede Linie ist genau eine Verbindung oder Zuordnung aus den Daten. Die Schritte folgen der Struktur des Graphen vom am stärksten verbundenen Begriff aus, nicht einer Zeitachse.",
          "The diagram is made from the same data as the list: every line is exactly one relation or link from the data. The steps follow the structure of the graph from the most connected term outwards, not a timeline.")}
      </p>

      <div class="diagram-controls" role="group" aria-label={pick("Aufbau des Diagramms", "Building up the diagram")}>
        <button type="button" class="control" onClick={() => go(0)} disabled={step === 0}>
          {pick("Von vorn", "From the start")}
        </button>
        <button type="button" class="control" onClick={() => go(step - 1)} disabled={step === 0} aria-label={pick("Einen Schritt zurück", "One step back")}>
          ◀
        </button>
        <button
          type="button"
          class="control"
          onClick={togglePlay}
          aria-pressed={playing}
        >
          {playing ? pick("Anhalten", "Pause") : pick("Abspielen", "Play")}
        </button>
        <button type="button" class="control" onClick={() => go(step + 1)} disabled={step === total} aria-label={pick("Einen Schritt vor", "One step forward")}>
          ▶
        </button>
        <label class="step-slider">
          <span>
            {pick(`Schritt ${step} von ${total}`, `Step ${step} of ${total}`)}
          </span>
          <input
            type="range"
            min={0}
            max={total}
            value={step}
            onInput={(e) => go(Number((e.target as HTMLInputElement).value))}
          />
        </label>
        <button type="button" class="control" onClick={() => setFit(!fit)} aria-pressed={!fit}>
          {fit ? pick("Originalgröße", "Original size") : pick("An Breite anpassen", "Fit to width")}
        </button>
        <button type="button" class="control" onClick={download}>
          {pick("Als SVG herunterladen", "Download as SVG")}
        </button>
      </div>

      <div class="diagram-scroll" tabIndex={0} role="region" aria-label={pick("Diagramm, seitlich scrollbar", "Diagram, scrolls sideways")}>
        <DiagramSvg
          diagram={diagram}
          nodes={visible.nodes}
          edges={visible.edges}
          latest={latest}
          linked={visible.linked}
          fit={fit}
          title={title}
          caption={caption}
          svgRef={svgRef}
        />
      </div>

      <ul class="diagram-legend">
        <li>
          <span class="swatch" style={{ background: COLORS.normFill, borderColor: COLORS.normStroke }} /> {pick("Paragraph", "Section")}
        </li>
        <li>
          <span class="swatch round" style={{ background: COLORS.conceptFill, borderColor: COLORS.conceptStroke }} /> {pick("Begriff", "Term")}
        </li>
        <li>
          <span class="line" style={{ borderColor: COLORS.edge }} /> {pick("Verbindung (Pfeil von Subjekt zu Objekt; ohne Pfeil: gilt in beide Richtungen)",
            "Relation (arrow from subject to object; without an arrow: applies both ways)")}
        </li>
        <li>
          <span class="line thick" style={{ borderColor: COLORS.disagree }} /> {pick("Modelle uneinig", "Models disagree")}
        </li>
        <li>
          <span class="line dashed" style={{ borderColor: COLORS.normLink }} /> {pick("ist geregelt in (Begriff → Paragraph)", "is governed by (term → section)")}
        </li>
        <li>
          <span class="line thick" style={{ borderColor: COLORS.latest }} /> {pick("zuletzt hinzugekommen", "added last")}
        </li>
      </ul>
    </>
  );
}

function clamp(value: number, total: number): number {
  return Math.min(total, Math.max(0, Math.round(value)));
}
