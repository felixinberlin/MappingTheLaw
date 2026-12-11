import type { Ref } from "preact";
import { dataLang, pick } from "@mappingthelaw/explorer/language";
import type { Diagram, DiagramEdge, DiagramNode } from "./layout.js";
import { LAYOUT } from "./layout.js";

// Fixed colours instead of CSS classes, so a downloaded SVG looks the same
// outside the demo (presentations, documents, video frames).
export const COLORS = {
  background: "#fbf7f0",
  text: "#1d2a44",
  muted: "#55607a",
  normFill: "#dbe8f7",
  normStroke: "#1f5fa8",
  conceptFill: "#fff4e0",
  conceptStroke: "#b86e00",
  edge: "#1d2a44",
  disagree: "#b86e00",
  normLink: "#7a8599",
  latest: "#1f5fa8",
  labelFill: "#ffffff",
} as const;

const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans", sans-serif';
const CAPTION_HEIGHT = 40;

interface Props {
  diagram: Diagram;
  nodes: DiagramNode[];
  edges: DiagramEdge[];
  latest: string | null;
  /** Nodes that take part in a shown edge; the others are drawn faded. */
  linked: ReadonlySet<string>;
  /** Scale to the container width instead of the natural size. */
  fit: boolean;
  title: string;
  caption: string;
  svgRef?: Ref<SVGSVGElement>;
}

export function DiagramSvg({ diagram, nodes, edges, latest, linked, fit, title, caption, svgRef }: Props) {
  const width = diagram.width;
  const height = diagram.height + CAPTION_HEIGHT;
  const concepts = nodes.filter((n) => n.kind === "concept").length;
  const relations = edges.filter((e) => e.kind === "relation").length;
  const links = edges.length - relations;

  return (
    <svg
      ref={svgRef}
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${width} ${height}`}
      width={fit ? "100%" : width}
      height={fit ? undefined : height}
      role="img"
      aria-labelledby="diagram-title diagram-desc"
      font-family={FONT}
    >
      <title id="diagram-title">{title}</title>
      <desc id="diagram-desc">
        {pick(`${concepts} Begriffe, ${relations} Verbindungen zwischen Begriffen und ${links} Zuordnungen zu Paragraphen. ${caption}`,
          `${concepts} terms, ${relations} relations between terms and ${links} links to sections. ${caption}`)}
      </desc>
      <defs>
        {(["edge", "disagree", "latest"] as const).map((kind) => (
          <marker
            key={kind}
            id={`arrow-${kind}`}
            viewBox="0 0 10 10"
            refX="9"
            refY="5"
            markerWidth="7"
            markerHeight="7"
            orient="auto-start-reverse"
          >
            <path d="M 0 0 L 10 5 L 0 10 z" fill={COLORS[kind]} />
          </marker>
        ))}
      </defs>
      <rect width={width} height={height} fill={COLORS.background} />

      {edges.map((edge) => (
        <EdgeLine key={edge.id} edge={edge} isLatest={edge.id === latest} />
      ))}
      {nodes.map((node) => (
        <NodeBox key={node.id} node={node} faded={!linked.has(node.id)} />
      ))}
      {edges
        .filter((e) => e.label)
        .map((edge) => (
          <EdgeLabel key={`label-${edge.id}`} edge={edge} isLatest={edge.id === latest} />
        ))}

      <text x={LAYOUT.margin} y={height - 16} font-size="13" fill={COLORS.muted}>
        {caption}
      </text>
    </svg>
  );
}

function EdgeLine({ edge, isLatest }: { edge: DiagramEdge; isLatest: boolean }) {
  const kind = isLatest ? "latest" : edge.disagree ? "disagree" : "edge";
  if (edge.kind === "normLink") {
    return (
      <path
        d={edge.path}
        fill="none"
        stroke={isLatest ? COLORS.latest : COLORS.normLink}
        stroke-width={isLatest ? 2.5 : 1.25}
        stroke-dasharray="5 4"
        marker-end={`url(#arrow-${isLatest ? "latest" : "edge"})`}
        data-edge={edge.id}
      />
    );
  }
  return (
    <path
      d={edge.path}
      fill="none"
      stroke={COLORS[kind]}
      stroke-width={isLatest ? 3 : edge.disagree ? 2.25 : 1.5}
      marker-end={edge.symmetric ? undefined : `url(#arrow-${kind})`}
      data-edge={edge.id}
    />
  );
}

function EdgeLabel({ edge, isLatest }: { edge: DiagramEdge; isLatest: boolean }) {
  const width = edge.label.length * 6.2 + 10;
  return (
    <g>
      <rect
        x={edge.labelX - width / 2}
        y={edge.labelY - 9}
        width={width}
        height={18}
        rx={4}
        fill={COLORS.labelFill}
        stroke={isLatest ? COLORS.latest : edge.disagree ? COLORS.disagree : "none"}
      />
      <text x={edge.labelX} y={edge.labelY + 4} font-size="11" text-anchor="middle" fill={COLORS.text}>
        {edge.label}
      </text>
    </g>
  );
}

function NodeBox({ node, faded }: { node: DiagramNode; faded: boolean }) {
  const isNorm = node.kind === "norm";
  const firstLineY = node.y + node.h / 2 - ((node.lines.length - 1) * LAYOUT.lineHeight) / 2 + 4.5;
  return (
    <g data-node={node.id} opacity={faded ? 0.35 : 1}>
      <rect
        x={node.x}
        y={node.y}
        width={node.w}
        height={node.h}
        rx={isNorm ? 6 : 14}
        fill={isNorm ? COLORS.normFill : COLORS.conceptFill}
        stroke={isNorm ? COLORS.normStroke : COLORS.conceptStroke}
        stroke-width="1.5"
      />
      <text
        x={node.x + node.w / 2}
        y={firstLineY}
        font-size={isNorm ? 15 : 12}
        font-weight={isNorm ? 700 : 600}
        text-anchor="middle"
        fill={COLORS.text}
        lang={dataLang}
      >
        {node.lines.map((line, i) => (
          <tspan key={i} x={node.x + node.w / 2} dy={i === 0 ? 0 : LAYOUT.lineHeight}>
            {line}
          </tspan>
        ))}
      </text>
    </g>
  );
}
