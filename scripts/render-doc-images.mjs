#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
// Deterministically renders the documentation illustrations in docs/images/:
//   - statement-anatomy.svg     (three-layer separation & abstention rule)
//   - explorer-widerspruch.svg  (real Release 0.1.0 neighborhood around Widerspruch)
//   - horizon-roadmap.svg       (from today's foundation to shared public infrastructure)

import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = new URL("../", import.meta.url);
const outDir = new URL("../docs/images/", import.meta.url);

const FONT = "system-ui, -apple-system, Segoe UI, Roboto, Noto Sans, sans-serif";

const esc = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

function wrapText(text, maxChars) {
  const words = text.trim().split(/\s+/);
  const lines = [];
  let current = "";
  for (const w of words) {
    if (!current) {
      current = w;
    } else if (current.length + 1 + w.length <= maxChars) {
      current += " " + w;
    } else {
      lines.push(current);
      current = w;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function tspans(lines, x, startY, lineHeight) {
  return lines
    .map((line, i) => `<tspan x="${x}" y="${(startY + i * lineHeight).toFixed(1)}">${esc(line)}</tspan>`)
    .join("");
}

const PREDICATE_DE = {
  related_to: "hängt zusammen mit",
  governed_by: "ist geregelt in",
  requires: "setzt voraus",
  broader_than: "ist Oberbegriff zu",
  triggers: "kann auslösen",
  part_of: "ist Teil von",
  close_match: "entspricht weitgehend",
  exception_to: "ist Ausnahme zu",
  supersedes: "ersetzt",
  identifies: "kennzeichnet",
  evidence_for: "kann belegen",
  exact_match: "ist gleichbedeutend mit",
};

const SYMMETRIC = new Set(["related_to", "close_match", "exact_match"]);

// ---------------------------------------------------------------------------
// 1. statement-anatomy.svg
// ---------------------------------------------------------------------------
function renderStatementAnatomy() {
  const W = 1380;
  const H = 564;
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-labelledby="anat-title anat-desc" font-family="${esc(FONT)}">
  <title id="anat-title">Mapping the Law · Aufbau einer prüfbaren Rechtsaussage</title>
  <desc id="anat-desc">Eine einzelne Verbindung im Wissensgraphen trennt Quelle und Geltungszeitraum, Bewertung durch Sprachmodelle und menschliche Fachprüfung, damit nachnutzende Anwendungen bei offenen oder strittigen Stellen sich enthalten können.</desc>
  <defs>
    <marker id="arr-ink" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto">
      <path d="M 0 0.8 L 9.5 5 L 0 9.2 z" fill="#1d2a44"/>
    </marker>
    <marker id="arr-blue" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto">
      <path d="M 0 0.8 L 9.5 5 L 0 9.2 z" fill="#1f5fa8"/>
    </marker>
    <marker id="arr-green" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto">
      <path d="M 0 0.8 L 9.5 5 L 0 9.2 z" fill="#1c6b48"/>
    </marker>
    <marker id="arr-amber" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto">
      <path d="M 0 0.8 L 9.5 5 L 0 9.2 z" fill="#a86200"/>
    </marker>
  </defs>

  <rect width="${W}" height="${H}" rx="12" fill="#fbf7f0"/>
  <rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="11" fill="none" stroke="#e4dccb" stroke-width="1.5"/>

  <!-- Header -->
  <text x="36" y="42" font-size="21" font-weight="700" fill="#1d2a44">Warum eine Verbindung mehr ist als eine KI-Antwort</text>
  <text x="36" y="66" font-size="13.5" fill="#4c5870">Kein einzelnes Feld „Wahrheit“: Quelle, Modellentwurf und menschliche Fachprüfung bleiben getrennt — bis in jede Anwendung.</text>

  <!-- COLUMN 1: The Statement -->
  <rect x="32" y="88" width="384" height="420" rx="12" fill="#ffffff" stroke="#d5ccb8" stroke-width="1.5"/>
  <rect x="32" y="88" width="384" height="38" rx="12" fill="#efe8da"/>
  <rect x="32" y="114" width="384" height="12" fill="#efe8da"/>
  <text x="52" y="113" font-size="13" font-weight="700" letter-spacing="0.4" fill="#1d2a44">1 · EINE AUSSAGE IM GRAPHEN</text>

  <!-- Concept S -->
  <rect x="56" y="146" width="336" height="58" rx="12" fill="#fff4e0" stroke="#b86e00" stroke-width="1.5"/>
  <text x="224" y="171" font-size="13.5" font-weight="700" text-anchor="middle" fill="#1d2a44">Versagungsbescheid wegen</text>
  <text x="224" y="191" font-size="13.5" font-weight="700" text-anchor="middle" fill="#1d2a44">fehlender Mitwirkung</text>

  <!-- Predicate arrow -->
  <line x1="224" y1="204" x2="224" y2="256" stroke="#1d2a44" stroke-width="2" marker-end="url(#arr-ink)"/>
  <rect x="156" y="216" width="136" height="24" rx="12" fill="#1d2a44"/>
  <text x="224" y="232.5" font-size="12" font-weight="600" text-anchor="middle" fill="#ffffff">setzt voraus</text>

  <!-- Concept O -->
  <rect x="56" y="262" width="336" height="54" rx="12" fill="#fff4e0" stroke="#b86e00" stroke-width="1.5"/>
  <text x="224" y="286" font-size="13.5" font-weight="700" text-anchor="middle" fill="#1d2a44">Aufforderung zur Mitwirkung</text>
  <text x="224" y="304" font-size="11.5" text-anchor="middle" fill="#55607a">mit schriftlichem Hinweis auf die Folgen</text>

  <!-- Norm box -->
  <line x1="224" y1="316" x2="224" y2="352" stroke="#1f5fa8" stroke-width="1.5" stroke-dasharray="5 4" marker-end="url(#arr-blue)"/>
  <rect x="166" y="323" width="116" height="20" rx="4" fill="#ffffff"/>
  <text x="224" y="337" font-size="11" font-weight="600" text-anchor="middle" fill="#1f5fa8">ist geregelt in</text>

  <rect x="56" y="358" width="336" height="56" rx="8" fill="#dbe8f7" stroke="#1f5fa8" stroke-width="1.5"/>
  <text x="224" y="381" font-size="14" font-weight="700" text-anchor="middle" fill="#1d2a44">§ 66 Abs. 3 SGB I</text>
  <text x="224" y="400" font-size="11.5" text-anchor="middle" fill="#324668">Quellenstand 23.11.2026 · gilt seit 01.01.2005</text>

  <!-- Digest footer note inside card 1 -->
  <rect x="56" y="430" width="336" height="56" rx="8" fill="#f6f2e9" stroke="#e2dac8" stroke-width="1"/>
  <text x="72" y="450" font-size="11.5" font-weight="600" fill="#1d2a44">SHA-256-Digest über Aussage + Belege</text>
  <text x="72" y="467" font-size="11" fill="#55607a">Ändert sich Fassung oder Beleg, veralten</text>
  <text x="72" y="481" font-size="11" fill="#55607a">frühere Fachstimmen automatisch.</text>

  <!-- Connector 1 -> 2 -->
  <line x1="416" y1="298" x2="450" y2="298" stroke="#1d2a44" stroke-width="2" marker-end="url(#arr-ink)"/>

  <!-- COLUMN 2: Three Strictly Separate Layers -->
  <rect x="456" y="88" width="468" height="420" rx="12" fill="#ffffff" stroke="#d5ccb8" stroke-width="1.5"/>
  <rect x="456" y="88" width="468" height="38" rx="12" fill="#efe8da"/>
  <rect x="456" y="114" width="468" height="12" fill="#efe8da"/>
  <text x="476" y="113" font-size="13" font-weight="700" letter-spacing="0.4" fill="#1d2a44">2 · DREI GETRENNTE PRÜFEBENEN</text>

  <!-- Layer A: Official Source -->
  <rect x="476" y="142" width="428" height="102" rx="10" fill="#f3f7fc" stroke="#9ab8df" stroke-width="1.25"/>
  <text x="494" y="165" font-size="12.5" font-weight="700" fill="#1f5fa8">Amtliche Quelle &amp; Fassung (ELI / LegalDocML.de)</text>
  <text x="494" y="185" font-size="11.5" fill="#1d2a44">Verweist auf Gesetz, Verkündungsfassung und Absatz.</text>
  <text x="494" y="203" font-size="11.5" fill="#1d2a44">Verbindet Paragraphen mit Verwaltungsleistungen (FIM).</text>
  <text x="494" y="222" font-size="11" font-weight="700" fill="#324668">Bei Gesetzesänderung: betroffene Stimmen werden ↻ veraltet.</text>

  <!-- Layer B: Language Models -->
  <rect x="476" y="256" width="428" height="102" rx="10" fill="#fdf8ee" stroke="#dfbe82" stroke-width="1.25"/>
  <text x="494" y="279" font-size="12.5" font-weight="700" fill="#945700">Modellbewertung (nur Vorfilter, nie Fachstatus)</text>
  <text x="494" y="299" font-size="11.5" fill="#1d2a44">9 Sprachmodelle gefragt · Zustimmung, Ablehnung, Alternative.</text>
  <text x="494" y="317" font-size="11.5" fill="#1d2a44">Sortiert Prüfpakete: Modell-Uneinigkeit zuerst für Menschen.</text>
  <text x="494" y="336" font-size="11" font-weight="700" fill="#945700">Auch 9 von 9 Modellen ergeben niemals „fachlich bestätigt“.</text>

  <!-- Layer C: Human Specialists -->
  <rect x="476" y="370" width="428" height="120" rx="10" fill="#f1f8f4" stroke="#8ec4a8" stroke-width="1.5"/>
  <text x="494" y="393" font-size="12.5" font-weight="700" fill="#1c6b48">Fachprüfung (Beratung · Anwaltschaft · Wissenschaft)</text>
  <text x="494" y="413" font-size="11.5" fill="#1d2a44">Pseudonyme Einzelstimmen: zustimmen · eingrenzen · ablehnen.</text>
  <text x="494" y="431" font-size="11.5" fill="#1d2a44">Jeder Einwand verlangt Paragraph + Quellenstand als Beleg.</text>
  <text x="494" y="451" font-size="11.5" font-weight="700" fill="#1c6b48">● offen  ·  ◐ strittig (Einwand sichtbar!)  ·  ✓ bestätigt</text>
  <text x="494" y="470" font-size="11" fill="#4c5870">Bestätigung ab Quorum + mindestens zwei verschiedenen Rollen.</text>

  <!-- Connector 2 -> 3 -->
  <line x1="924" y1="298" x2="958" y2="298" stroke="#1d2a44" stroke-width="2" marker-end="url(#arr-ink)"/>

  <!-- COLUMN 3: Downstream Application Behavior -->
  <rect x="964" y="88" width="384" height="420" rx="12" fill="#ffffff" stroke="#d5ccb8" stroke-width="1.5"/>
  <rect x="964" y="88" width="384" height="38" rx="12" fill="#efe8da"/>
  <rect x="964" y="114" width="384" height="12" fill="#efe8da"/>
  <text x="984" y="113" font-size="13" font-weight="700" letter-spacing="0.4" fill="#1d2a44">3 · WIRKUNG IN ANWENDUNGEN</text>

  <!-- Release badge -->
  <rect x="984" y="142" width="344" height="48" rx="8" fill="#f6f2e9" stroke="#d5ccb8" stroke-width="1"/>
  <text x="1156" y="162" font-size="12.5" font-weight="700" text-anchor="middle" fill="#1d2a44">Versionierter Release (CC BY 4.0)</text>
  <text x="1156" y="180" font-size="11" text-anchor="middle" fill="#55607a">JSON · RDF/SHACL · CSV · Cypher · OpenAPI</text>

  <line x1="1156" y1="190" x2="1072" y2="224" stroke="#1c6b48" stroke-width="1.75" marker-end="url(#arr-green)"/>
  <line x1="1156" y1="190" x2="1240" y2="224" stroke="#a86200" stroke-width="1.75" marker-end="url(#arr-amber)"/>

  <!-- Case 1: Confirmed -->
  <rect x="984" y="232" width="344" height="114" rx="10" fill="#eef8f2" stroke="#1c6b48" stroke-width="1.5"/>
  <text x="1002" y="256" font-size="12.5" font-weight="700" fill="#1c6b48">✓ Fachlich bestätigt (aktuelle Fassung)</text>
  <text x="1002" y="277" font-size="11.5" fill="#1d2a44">Anwendung zeigt den Zusammenhang mit</text>
  <text x="1002" y="295" font-size="11.5" fill="#1d2a44">amtlicher Fundstelle, Geltungszeitraum</text>
  <text x="1002" y="313" font-size="11.5" fill="#1d2a44">und Verweis auf den Prüfstand im Release.</text>
  <text x="1002" y="332" font-size="10.5" fill="#3e6150">Allgemeine Rechtsinformation, keine Rechtsberatung.</text>

  <!-- Case 2: Abstain -->
  <rect x="984" y="360" width="344" height="130" rx="10" fill="#fff6e8" stroke="#b86e00" stroke-width="1.5"/>
  <text x="1002" y="384" font-size="12.5" font-weight="700" fill="#945700">● Offen · ◐ Strittig · ↻ Veraltet</text>
  <text x="1002" y="405" font-size="11.5" font-weight="700" fill="#1d2a44">shouldAbstain() → Bewusste Enthaltung</text>
  <text x="1002" y="424" font-size="11.5" fill="#1d2a44">Keine Scheinsicherheit: Anwendung hält</text>
  <text x="1002" y="442" font-size="11.5" fill="#1d2a44">unbestätigte Aussagen zurück, nennt den</text>
  <text x="1002" y="460" font-size="11.5" fill="#1d2a44">Grund und verweist auf Beratungsstellen.</text>

  <!-- Bottom caption -->
  <text x="36" y="540" font-size="12.5" fill="#55607a">Mapping the Law · Prinzipien des Kerns (@mappingthelaw/core) · Stand Release 0.1.0: alle 668 Verbindungen stehen ehrlich auf „● offen“ (noch 0 Fachstimmen).</text>
</svg>
`;
}

// ---------------------------------------------------------------------------
// 2. explorer-widerspruch.svg — Real data from Release 0.1.0!
// ---------------------------------------------------------------------------
function renderExplorerWiderspruch() {
  const concepts = JSON.parse(readFileSync(new URL("../data/releases/0.1.0/concepts.json", import.meta.url), "utf8"));
  const norms = JSON.parse(readFileSync(new URL("../data/releases/0.1.0/norms.json", import.meta.url), "utf8"));
  const relations = JSON.parse(readFileSync(new URL("../data/releases/0.1.0/relations.json", import.meta.url), "utf8"));
  const assessments = JSON.parse(readFileSync(new URL("../data/releases/0.1.0/model-assessments.json", import.meta.url), "utf8"));

  const cMap = new Map(concepts.map((c) => [`concept:${c.id}`, c.label]));
  const nMap = new Map(norms.map((n) => [`norm:${n.key}`, n.fundstelle + (n.title ? ` · ${n.title}` : "")]));
  const aMap = new Map(assessments.map((a) => [a.relationId, a]));

  const FOCUS = "concept:CONCEPT_SGB2_WIDERSPRUCH";
  const focusLabel = cMap.get(FOCUS);
  const incident = relations.filter((r) => r.s === FOCUS || r.o === FOCUS);

  // Group by neighbor node just like focusLayout
  const byNeighbour = new Map();
  for (const r of incident) {
    const other = r.s === FOCUS ? r.o : r.s;
    if (other === FOCUS) continue;
    const entry = byNeighbour.get(other) ?? {
      key: other,
      kind: other.startsWith("norm:") ? "norm" : "concept",
      label: cMap.get(other) ?? nMap.get(other) ?? other,
      edges: [],
    };
    entry.edges.push(r);
    byNeighbour.set(other, entry);
  }

  const left = [];
  const right = [];
  const either = [];
  const sortKey = (entry) =>
    (entry.kind === "norm" ? "0_" : "1_") + entry.edges.map((e) => e.p).sort().join(" ") + "_" + entry.label;

  for (const entry of [...byNeighbour.values()].sort((a, b) => sortKey(a).localeCompare(sortKey(b), "de"))) {
    const dirs = new Set(entry.edges.filter((e) => !SYMMETRIC.has(e.p)).map((e) => (e.o === FOCUS ? "in" : "out")));
    if (dirs.size !== 1) either.push(entry);
    else if (dirs.has("in")) left.push(entry);
    else right.push(entry);
  }
  for (const entry of either) {
    (left.length <= right.length ? left : right).push(entry);
  }

  const W = 1680;
  const H = 856;
  const CX = W / 2;
  const CY = 448;
  const TOP_Y = 132;
  const BOT_Y = 764;

  function placeColumn(list, xCenter) {
    const n = list.length;
    return list.map((item, idx) => {
      const y = n === 1 ? (TOP_Y + BOT_Y) / 2 : TOP_Y + (idx * (BOT_Y - TOP_Y)) / (n - 1);
      return { ...item, x: xCenter, y };
    });
  }

  const leftPlaced = placeColumn(left, 224);
  const rightPlaced = placeColumn(right, W - 224);

  const BOX_W = 348;
  const CENTER_W = 284;
  const CENTER_H = 104;

  const edgeSvg = [];
  const labelSvg = [];
  const nodeSvg = [];

  const bezier = (p0, p1, p2, p3, t) => {
    const u = 1 - t;
    return u * u * u * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t * p3;
  };

  function drawSide(placed, side) {
    for (const item of placed) {
      const hasDisagree = item.edges.some((e) => {
        const a = aMap.get(e.id);
        return a && (a.reject > 0 || a.counterProposal > 0 || a.agreement === "disputed");
      });
      const primary = item.edges[0];
      const isGov = primary.p === "governed_by";
      const isSym = item.edges.every((e) => SYMMETRIC.has(e.p));
      const stroke = hasDisagree ? "#b86e00" : isGov ? "#1f5fa8" : "#1d2a44";
      const strokeW = hasDisagree ? 2.4 : isGov ? 1.6 : 1.75;
      const dash = isGov ? ' stroke-dasharray="6 4"' : "";

      const boxEdgeX = side === "left" ? item.x + BOX_W / 2 : item.x - BOX_W / 2;
      const centerEdgeX = side === "left" ? CX - CENTER_W / 2 : CX + CENTER_W / 2;
      const centerEdgeY = CY + (item.y - CY) * 0.22;

      // Determine arrow direction along path
      const pointsToCenter = !isSym && primary.o === FOCUS;
      const x1 = pointsToCenter ? boxEdgeX : centerEdgeX;
      const y1 = pointsToCenter ? item.y : centerEdgeY;
      const x2 = pointsToCenter ? centerEdgeX : boxEdgeX;
      const y2 = pointsToCenter ? centerEdgeY : item.y;

      const c1x = x1 + (x2 - x1) * 0.45;
      const c2x = x1 + (x2 - x1) * 0.55;
      const markerId = hasDisagree ? "arr-dis" : isGov ? "arr-gov" : "arr-std";
      const markerAttr = isSym ? "" : ` marker-end="url(#${markerId})"`;

      edgeSvg.push(
        `<path d="M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${c1x.toFixed(1)} ${y1.toFixed(1)}, ${c2x.toFixed(1)} ${y2.toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}" fill="none" stroke="${stroke}" stroke-width="${strokeW}"${dash}${markerAttr} data-neighbor="${esc(item.key)}"/>`
      );

      // Place pill directly on its own cubic Bezier curve and clamp inside the channel so it never touches a node card
      const t = pointsToCenter ? 0.34 : 0.66;
      const rawMidX = bezier(x1, c1x, c2x, x2, t);
      const midY = bezier(y1, y1, y2, y2, t);
      const predNames = [...new Set(item.edges.map((e) => PREDICATE_DE[e.p] ?? e.p))];
      let pillText = predNames.join(" · ");
      if (hasDisagree) {
        const disEdge = item.edges.find((e) => {
          const a = aMap.get(e.id);
          return a && (a.reject > 0 || a.counterProposal > 0);
        });
        const a = disEdge ? aMap.get(disEdge.id) : null;
        if (a) pillText += ` (${a.agree + a.carried}/${a.answered})`;
      }
      const pillW = Math.max(92, pillText.length * 6.4 + 20);
      const minX = Math.min(boxEdgeX, centerEdgeX) + pillW / 2 + 12;
      const maxX = Math.max(boxEdgeX, centerEdgeX) - pillW / 2 - 12;
      const midX = minX <= maxX ? Math.min(maxX, Math.max(minX, rawMidX)) : (boxEdgeX + centerEdgeX) / 2;
      labelSvg.push(
        `<g><rect x="${(midX - pillW / 2).toFixed(1)}" y="${(midY - 10.5).toFixed(1)}" width="${pillW.toFixed(1)}" height="21" rx="10.5" fill="#ffffff" stroke="${hasDisagree ? "#b86e00" : isGov ? "#9ab8df" : "#d8d0c0"}" stroke-width="${hasDisagree ? "1.5" : "1"}"/><text x="${midX.toFixed(1)}" y="${(midY + 4).toFixed(1)}" font-size="10.8" font-weight="${hasDisagree ? "700" : "500"}" text-anchor="middle" fill="${hasDisagree ? "#945700" : isGov ? "#1f5fa8" : "#1d2a44"}">${esc(pillText)}</text></g>`
      );

      // Node card (supports up to 3 lines so no concept title is ever truncated)
      const lines = wrapText(item.label, 38).slice(0, 3);
      const boxH = lines.length === 3 ? 66 : lines.length === 2 ? 52 : 38;
      const isNorm = item.kind === "norm";
      const fill = isNorm ? "#dbe8f7" : hasDisagree ? "#fff0d4" : "#fff4e0";
      const border = isNorm ? "#1f5fa8" : "#b86e00";
      const rx = isNorm ? 7 : 13;
      const textStartY = item.y - ((lines.length - 1) * 15) / 2 + 4.5;

      nodeSvg.push(
        `<g data-node="${esc(item.key)}"><rect x="${(item.x - BOX_W / 2).toFixed(1)}" y="${(item.y - boxH / 2).toFixed(1)}" width="${BOX_W}" height="${boxH}" rx="${rx}" fill="${fill}" stroke="${border}" stroke-width="${hasDisagree ? "2" : "1.5"}"/><text x="${item.x.toFixed(1)}" font-size="12.2" font-weight="${isNorm ? "700" : "600"}" text-anchor="middle" fill="#1d2a44">${tspans(lines, item.x, textStartY, 15)}</text></g>`
      );
    }
  }

  drawSide(leftPlaced, "left");
  drawSide(rightPlaced, "right");

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-labelledby="exp-title exp-desc" font-family="${esc(FONT)}">
  <title id="exp-title">Mapping the Law · Explorer-Nachbarschaft zu „${esc(focusLabel)}“ (Release 0.1.0)</title>
  <desc id="exp-desc">Echte Nachbarschaft aus Release 0.1.0 mit ${incident.length} Verbindungen rund um den Begriff „${esc(focusLabel)}“: Bescheide, die einen Widerspruch auslösen können, Voraussetzungen, Rechtsfolgen, verknüpfte Paragraphen im SGG sowie eine von Sprachmodellen unterschiedlich bewertete Verbindung.</desc>
  <defs>
    <marker id="arr-std" viewBox="0 0 10 10" refX="8.8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
      <path d="M 0 0.8 L 9.5 5 L 0 9.2 z" fill="#1d2a44"/>
    </marker>
    <marker id="arr-gov" viewBox="0 0 10 10" refX="8.8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
      <path d="M 0 0.8 L 9.5 5 L 0 9.2 z" fill="#1f5fa8"/>
    </marker>
    <marker id="arr-dis" viewBox="0 0 10 10" refX="8.8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
      <path d="M 0 0.8 L 9.5 5 L 0 9.2 z" fill="#b86e00"/>
    </marker>
  </defs>

  <rect width="${W}" height="${H}" rx="12" fill="#fbf7f0"/>
  <rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="11" fill="none" stroke="#e4dccb" stroke-width="1.5"/>

  <!-- Top Header Bar (Explorer Chrome Preview) -->
  <rect x="24" y="20" width="${W - 48}" height="64" rx="10" fill="#ffffff" stroke="#d5ccb8" stroke-width="1.25"/>
  <text x="46" y="47" font-size="18" font-weight="700" fill="#1d2a44">Explorer-Fokusansicht · „${esc(focusLabel)}“</text>
  <text x="46" y="68" font-size="12.5" fill="#55607a">Erzeugt aus Release 0.1.0 (${incident.length} direkte Verbindungen zu ${byNeighbour.size} Nachbarknoten aus 668 Verbindungen insgesamt)</text>

  <!-- Legend pills in header -->
  <rect x="${W - 484}" y="34" width="132" height="34" rx="8" fill="#dbe8f7" stroke="#1f5fa8" stroke-width="1.25"/>
  <text x="${W - 418}" y="55" font-size="12" font-weight="700" text-anchor="middle" fill="#1d2a44">Gesetzesnorm</text>

  <rect x="${W - 340}" y="34" width="132" height="34" rx="14" fill="#fff4e0" stroke="#b86e00" stroke-width="1.25"/>
  <text x="${W - 274}" y="55" font-size="12" font-weight="600" text-anchor="middle" fill="#1d2a44">Rechtsbegriff</text>

  <rect x="${W - 196}" y="34" width="152" height="34" rx="14" fill="#fff0d4" stroke="#b86e00" stroke-width="2"/>
  <text x="${W - 120}" y="55" font-size="12" font-weight="700" text-anchor="middle" fill="#945700">Modelle uneinig</text>

  <!-- Edges -->
  ${edgeSvg.join("\n  ")}

  <!-- Edge Labels -->
  ${labelSvg.join("\n  ")}

  <!-- Center Focus Node -->
  <g data-node="${FOCUS}">
    <rect x="${CX - CENTER_W / 2 - 5}" y="${CY - CENTER_H / 2 - 5}" width="${CENTER_W + 10}" height="${CENTER_H + 10}" rx="22" fill="none" stroke="#1f5fa8" stroke-width="2" stroke-opacity="0.28"/>
    <rect x="${CX - CENTER_W / 2}" y="${CY - CENTER_H / 2}" width="${CENTER_W}" height="${CENTER_H}" rx="18" fill="#1d2a44" stroke="#1f5fa8" stroke-width="2.5"/>
    <text x="${CX}" y="${CY - 16}" font-size="15.5" font-weight="700" text-anchor="middle" fill="#ffffff">Widerspruch gegen einen</text>
    <text x="${CX}" y="${CY + 5}" font-size="15.5" font-weight="700" text-anchor="middle" fill="#ffffff">Verwaltungsakt</text>
    <rect x="${CX - 108}" y="${CY + 18}" width="216" height="22" rx="11" fill="#2e3f63"/>
    <text x="${CX}" y="${CY + 33}" font-size="11" font-weight="600" text-anchor="middle" fill="#dbe8f7">● Fachstatus: offen · ${incident.length} Verbindungen</text>
  </g>

  <!-- Neighbor Nodes -->
  ${nodeSvg.join("\n  ")}

  <!-- Caption Footer -->
  <text x="32" y="830" font-size="12.5" fill="#55607a">Mapping the Law · Release 0.1.0 (Datenstand 23.11.2026) · Gestrichelt: „ist geregelt in“ · Kräftig bernsteinfarben: Modelle uneinig (6/9 ja, 3 nein) · Keine Fachprüfung</text>
</svg>
`;
}

// ---------------------------------------------------------------------------
// 3. horizon-roadmap.svg — What is built & what it can become
// ---------------------------------------------------------------------------
function renderHorizonRoadmap() {
  const W = 1280;
  const H = 492;
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-labelledby="hor-title hor-desc" font-family="${esc(FONT)}">
  <title id="hor-title">Mapping the Law · Vom offenen Fundament zur gemeinsamen öffentlichen Infrastruktur</title>
  <desc id="hor-desc">Drei Ausbaustufen: Heute stehen der deterministische Kern, Release 0.1.0, Explorer, Referenzanwendung und offene Austauschformate bereit. Im nächsten Schritt prüfen Fachleute aus Beratung, Anwaltschaft und Wissenschaft Themenpakete. Daraus wächst eine offene Wissensinfrastruktur für unabhängige soziale Anwendungen.</desc>
  <defs>
    <marker id="arr-step" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7.5" markerHeight="7.5" orient="auto">
      <path d="M 0 0.8 L 9.5 5 L 0 9.2 z" fill="#1f5fa8"/>
    </marker>
  </defs>

  <rect width="${W}" height="${H}" rx="12" fill="#fbf7f0"/>
  <rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="11" fill="none" stroke="#e4dccb" stroke-width="1.5"/>

  <text x="36" y="42" font-size="21" font-weight="700" fill="#1d2a44">Was heute da ist — und was gemeinsam daraus entstehen kann</text>
  <text x="36" y="66" font-size="13.5" fill="#4c5870">Die technische Architektur steht bereit. Der nächste große Schritt gehört den Menschen mit Fachkenntnis im Sozialrecht.</text>

  <!-- Stage 1: Today -->
  <rect x="32" y="92" width="376" height="348" rx="12" fill="#ffffff" stroke="#1f5fa8" stroke-width="2"/>
  <rect x="32" y="92" width="376" height="44" rx="12" fill="#dbe8f7"/>
  <rect x="32" y="122" width="376" height="14" fill="#dbe8f7"/>
  <text x="52" y="120" font-size="13.5" font-weight="700" fill="#1d2a44">HEUTE DA · TECHNISCHES FUNDAMENT</text>

  <text x="52" y="162" font-size="13" font-weight="700" fill="#1f5fa8">✓ Deterministischer Kern (Apache-2.0)</text>
  <text x="52" y="181" font-size="12" fill="#3b465c">Offline lauffähig, ohne Cloud-Konto, ohne KI-Zwang.</text>

  <text x="52" y="211" font-size="13" font-weight="700" fill="#1f5fa8">✓ Daten-Release 0.1.0 (CC BY 4.0)</text>
  <text x="52" y="230" font-size="12" fill="#3b465c">262 Begriffe · 186 Normen · 668 Verbindungen</text>
  <text x="52" y="247" font-size="12" fill="#3b465c">rund um SGB II, SGB I, SGB X, SGB III und SGG.</text>

  <text x="52" y="277" font-size="13" font-weight="700" fill="#1f5fa8">✓ Explorer, Stimmformular &amp; Referenz-App</text>
  <text x="52" y="296" font-size="12" fill="#3b465c">Interaktive Karte, barrierearme Liste, Enthaltungsregel.</text>

  <text x="52" y="326" font-size="13" font-weight="700" fill="#1f5fa8">✓ Offene Standards &amp; Prüfbarkeit</text>
  <text x="52" y="345" font-size="12" fill="#3b465c">JSON Schema, ELI/LegalDocML.de, FIM, RDF/SHACL,</text>
  <text x="52" y="362" font-size="12" fill="#3b465c">SPARQL, PROV-O, Neo4j/Cypher und DCAT-AP.de.</text>

  <rect x="52" y="382" width="336" height="40" rx="8" fill="#fff4e0" stroke="#dfbe82" stroke-width="1"/>
  <text x="220" y="406" font-size="11.5" font-weight="700" text-anchor="middle" fill="#945700">Stand heute: 0 Fachstimmen · alle 668 „offen“</text>

  <!-- Arrow 1 -> 2 -->
  <line x1="408" y1="266" x2="444" y2="266" stroke="#1f5fa8" stroke-width="2.25" marker-end="url(#arr-step)"/>

  <!-- Stage 2: Specialist Review Network -->
  <rect x="452" y="92" width="376" height="348" rx="12" fill="#ffffff" stroke="#b86e00" stroke-width="1.75"/>
  <rect x="452" y="92" width="376" height="44" rx="12" fill="#fff0d4"/>
  <rect x="452" y="122" width="376" height="14" fill="#fff0d4"/>
  <text x="472" y="120" font-size="13.5" font-weight="700" fill="#1d2a44">NÄCHSTER SCHRITT · FACHNETZWERK</text>

  <text x="472" y="162" font-size="13" font-weight="700" fill="#945700">→ Kleine Prüfpakete statt Mammutwerk</text>
  <text x="472" y="181" font-size="12" fill="#3b465c">15 Verbindungen in ~45 Minuten; die 89 zwischen</text>
  <text x="472" y="198" font-size="12" fill="#3b465c">Modellen strittigen Stellen kommen zuerst dran.</text>

  <text x="472" y="228" font-size="13" font-weight="700" fill="#945700">→ Vielfalt der Perspektiven</text>
  <text x="472" y="247" font-size="12" fill="#3b465c">Sozialberatungsstellen, Erwerbsloseninitiativen,</text>
  <text x="472" y="264" font-size="12" fill="#3b465c">Fachanwaltschaft, Law Clinics und Wissenschaft.</text>

  <text x="472" y="294" font-size="13" font-weight="700" fill="#945700">→ Handgeprüfte Belege &amp; Gesetzesfassungen</text>
  <text x="472" y="313" font-size="12" fill="#3b465c">Jede Aussage auf amtlichen Wortlaut zurückgeführt;</text>
  <text x="472" y="330" font-size="12" fill="#3b465c">automatische Hinweise, wenn sich ein Gesetz ändert.</text>

  <rect x="472" y="382" width="336" height="40" rx="8" fill="#f6f2e9" stroke="#d5ccb8" stroke-width="1"/>
  <text x="640" y="407" font-size="12" font-weight="600" text-anchor="middle" fill="#1d2a44">Ziel: erster externer Einwand bis Release 0.2.0</text>

  <!-- Arrow 2 -> 3 -->
  <line x1="828" y1="266" x2="864" y2="266" stroke="#1f5fa8" stroke-width="2.25" marker-end="url(#arr-step)"/>

  <!-- Stage 3: Public Infrastructure -->
  <rect x="872" y="92" width="376" height="348" rx="12" fill="#ffffff" stroke="#1c6b48" stroke-width="1.75"/>
  <rect x="872" y="92" width="376" height="44" rx="12" fill="#e2f3ea"/>
  <rect x="872" y="122" width="376" height="14" fill="#e2f3ea"/>
  <text x="892" y="120" font-size="13.5" font-weight="700" fill="#1d2a44">PERSPEKTIVE · ÖFFENTLICHES GUT</text>

  <text x="892" y="162" font-size="13" font-weight="700" fill="#1c6b48">★ Gemeinsame Basis für soziale Werkzeuge</text>
  <text x="892" y="181" font-size="12" fill="#3b465c">Bescheid-Erklärer, Fristenrechner, Beratungshilfen</text>
  <text x="892" y="198" font-size="12" fill="#3b465c">und Antrags-Wegweiser nutzen denselben Stand.</text>

  <text x="892" y="228" font-size="13" font-weight="700" fill="#1c6b48">★ Einmal klären, überall verbessern</text>
  <text x="892" y="247" font-size="12" fill="#3b465c">Kein Team muss Paragraphenketten im Stillen neu</text>
  <text x="892" y="264" font-size="12" fill="#3b465c">erfinden; ein Korrekturhinweis hilft allen Projekten.</text>

  <text x="892" y="294" font-size="13" font-weight="700" fill="#1c6b48">★ Ehrliche digitale Auskünfte für Ratsuchende</text>
  <text x="892" y="313" font-size="12" fill="#3b465c">Werkzeuge zeigen ihre Quellen offen — und wissen,</text>
  <text x="892" y="330" font-size="12" fill="#3b465c">wann ein Fall in menschliche Beratung gehört.</text>

  <rect x="892" y="382" width="336" height="40" rx="8" fill="#eef8f2" stroke="#8ec4a8" stroke-width="1"/>
  <text x="1060" y="406" font-size="11.5" font-weight="700" text-anchor="middle" fill="#1c6b48">Gleicher Zugang für alle Anwendungen (CC BY 4.0)</text>

  <text x="36" y="468" font-size="12.5" fill="#55607a">Mapping the Law · Offene Infrastruktur für allgemeines Rechtswissen · Keine Rechtsberatung im Einzelfall · Code: Apache-2.0 · Daten: CC BY 4.0</text>
</svg>
`;
}

export function generateDocImages() {
  return {
    "statement-anatomy.svg": renderStatementAnatomy(),
    "explorer-widerspruch.svg": renderExplorerWiderspruch(),
    "horizon-roadmap.svg": renderHorizonRoadmap(),
  };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const files = generateDocImages();
  for (const [name, content] of Object.entries(files)) {
    writeFileSync(new URL(name, outDir), content, "utf8");
    console.log(`wrote docs/images/${name} (${Buffer.byteLength(content)} bytes)`);
  }
}
