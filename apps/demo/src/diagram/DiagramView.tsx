import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import { formatDate } from "@mappingthelaw/package-text";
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
          <a href="#paket">← Als Liste ansehen</a>
        </p>
        <h1 tabIndex={-1}>Diagramm „{props.sample.package}“</h1>
        <div class="note" role="status">
          <p>
            Dieser Graph hat {size} Verbindungen und Zuordnungen. Ab {DIAGRAM_LIMIT} wird das Diagramm sehr dicht und
            schwer lesbar; die Liste ist dafür die bessere Ansicht.
          </p>
          <button type="button" class="control" onClick={() => setShowAnyway(true)}>
            Trotzdem anzeigen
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
        <a href="#paket">← Als Liste ansehen</a>
      </p>
      <h1 tabIndex={-1}>Diagramm „{sample.package}“</h1>
      <p class="lead">
        {sample.scope} · Datenstand {formatDate(sample.knownAt)}
      </p>
      <p class="note">
        Das Diagramm wird aus denselben Daten erzeugt wie die Liste: jede Linie ist genau eine Verbindung
        oder Zuordnung aus den Daten. Die Schritte folgen der Struktur des Graphen vom am stärksten
        verbundenen Begriff aus, nicht einer Zeitachse.
      </p>

      <div class="diagram-controls" role="group" aria-label="Aufbau des Diagramms">
        <button type="button" class="control" onClick={() => go(0)} disabled={step === 0}>
          Von vorn
        </button>
        <button type="button" class="control" onClick={() => go(step - 1)} disabled={step === 0} aria-label="Einen Schritt zurück">
          ◀
        </button>
        <button
          type="button"
          class="control"
          onClick={togglePlay}
          aria-pressed={playing}
        >
          {playing ? "Anhalten" : "Abspielen"}
        </button>
        <button type="button" class="control" onClick={() => go(step + 1)} disabled={step === total} aria-label="Einen Schritt vor">
          ▶
        </button>
        <label class="step-slider">
          <span>
            Schritt {step} von {total}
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
          {fit ? "Originalgröße" : "An Breite anpassen"}
        </button>
        <button type="button" class="control" onClick={download}>
          Als SVG herunterladen
        </button>
      </div>

      <div class="diagram-scroll" tabIndex={0} role="region" aria-label="Diagramm, seitlich scrollbar">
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
          <span class="swatch" style={{ background: COLORS.normFill, borderColor: COLORS.normStroke }} /> Paragraph
        </li>
        <li>
          <span class="swatch round" style={{ background: COLORS.conceptFill, borderColor: COLORS.conceptStroke }} /> Begriff
        </li>
        <li>
          <span class="line" style={{ borderColor: COLORS.edge }} /> Verbindung (Pfeil von Subjekt zu Objekt; ohne Pfeil:
          gilt in beide Richtungen)
        </li>
        <li>
          <span class="line thick" style={{ borderColor: COLORS.disagree }} /> Modelle uneinig
        </li>
        <li>
          <span class="line dashed" style={{ borderColor: COLORS.normLink }} /> ist geregelt in (Begriff → Paragraph)
        </li>
        <li>
          <span class="line thick" style={{ borderColor: COLORS.latest }} /> zuletzt hinzugekommen
        </li>
      </ul>
    </>
  );
}

function clamp(value: number, total: number): number {
  return Math.min(total, Math.max(0, Math.round(value)));
}
