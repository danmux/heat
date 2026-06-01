/**
 * Pipes layer (render helper). Draws pipe sections (flow-and-return as a double
 * line, flow-only as a single line), tees/endpoints, risers (a floor-link
 * badge), and the heat-source marker. Sections/nodes carry `data-section-id` /
 * `data-node-id` (+ `data-source`) for the editor's pointer FSM. Per-section
 * pressure drops are labelled when available.
 */
import { svg, type TemplateResult } from 'lit';
import type {
  HeatSource,
  PipeNode,
  PipeSection,
} from '../../types/pipework.ts';
import type { PipeResult } from '../../types/results.ts';
import type { ViewBox } from './viewbox.ts';
import {
  viewScale,
  LABEL_FONT_MM,
  HEAT_SOURCE_MM,
  PIPE_NODE_R_MM,
} from './viewbox.ts';

export interface PipesLayerProps {
  nodes: Map<string, PipeNode>;
  sections: PipeSection[];
  heatSource?: HeatSource;
  results: Map<string, PipeResult>;
  selectedId?: string;
  pendingNodeId?: string;
  vb: ViewBox;
}

export function renderPipesLayer(props: PipesLayerProps): TemplateResult {
  const scale = viewScale(props.vb);
  return svg`<g class="pipes-layer">
    ${props.sections.map((section) => renderSection(section, props, scale))}
    ${[...props.nodes.values()]
      .filter((n) => n.floorLevel === activeLevel(props))
      .map((node) => renderNode(node, props, scale))}
    ${renderHeatSource(props, scale)}
  </g>`;
}

function activeLevel(props: PipesLayerProps): number {
  // Sections drawn are already filtered to the active floor by the editor;
  // use the first section/heat source as the level hint, else 0.
  return props.sections[0]?.floorLevel ?? props.heatSource?.floorLevel ?? 0;
}

function renderSection(
  section: PipeSection,
  props: PipesLayerProps,
  scale: number,
): TemplateResult | null {
  const a = props.nodes.get(section.fromNodeId);
  const b = props.nodes.get(section.toNodeId);
  if (!a || !b) return null;
  const selected = section.id === props.selectedId;
  const stroke = scale * (selected ? 4 : 2.5);
  const color = selected ? 'var(--color-selected)' : 'var(--color-accent)';

  const dx = b.at.xMm - a.at.xMm;
  const dy = b.at.yMm - a.at.yMm;
  const len = Math.hypot(dx, dy) || 1;
  const off = (scale * 4) / len;
  const ox = -dy * off;
  const oy = dx * off;
  const mid = { x: (a.at.xMm + b.at.xMm) / 2, y: (a.at.yMm + b.at.yMm) / 2 };
  const result = props.results.get(section.id);

  const lines =
    section.function === 'flow-and-return'
      ? svg`
        <line x1=${a.at.xMm + ox} y1=${a.at.yMm + oy} x2=${b.at.xMm + ox} y2=${b.at.yMm + oy} stroke=${color} stroke-width=${stroke} />
        <line x1=${a.at.xMm - ox} y1=${a.at.yMm - oy} x2=${b.at.xMm - ox} y2=${b.at.yMm - oy} stroke=${color} stroke-width=${stroke} />`
      : svg`<line x1=${a.at.xMm} y1=${a.at.yMm} x2=${b.at.xMm} y2=${b.at.yMm} stroke=${color} stroke-width=${stroke} stroke-dasharray=${scale * 8} />`;

  return svg`<g data-section-id=${section.id}>
    <!-- fat invisible hit line for easy selection -->
    <line x1=${a.at.xMm} y1=${a.at.yMm} x2=${b.at.xMm} y2=${b.at.yMm}
      stroke="transparent" stroke-width=${scale * 12} data-section-id=${section.id} />
    ${lines}
    ${
      section.isRiser
        ? svg`<text x=${mid.x} y=${mid.y - LABEL_FONT_MM * 0.5} text-anchor="middle" font-size=${LABEL_FONT_MM * 0.75} fill="var(--color-warn)" pointer-events="none">⇅ riser</text>`
        : null
    }
    ${
      result
        ? svg`<text x=${mid.x} y=${mid.y + LABEL_FONT_MM} text-anchor="middle" font-size=${LABEL_FONT_MM * 0.7} fill="var(--color-muted)" pointer-events="none">${result.pressureDropKpa.toFixed(1)} kPa</text>`
        : null
    }
  </g>`;
}

function renderNode(
  node: PipeNode,
  props: PipesLayerProps,
  scale: number,
): TemplateResult | null {
  if (node.kind === 'heat-source') return null; // drawn separately
  const r = PIPE_NODE_R_MM * (node.kind === 'tee' ? 1 : 0.75);
  const pending = node.id === props.pendingNodeId;
  return svg`<circle
    data-node-id=${node.id}
    cx=${node.at.xMm} cy=${node.at.yMm} r=${r}
    fill=${pending ? 'var(--color-selected)' : 'var(--color-accent)'}
    stroke="var(--color-bg)" stroke-width=${scale}
  />`;
}

function renderHeatSource(
  props: PipesLayerProps,
  scale: number,
): TemplateResult | null {
  const hs = props.heatSource;
  if (!hs) return null;
  const s = HEAT_SOURCE_MM / 2;
  return svg`<g data-source="1" data-node-id=${hs.pipeNodeId}>
    <rect x=${hs.at.xMm - s} y=${hs.at.yMm - s} width=${s * 2} height=${s * 2}
      rx=${s * 0.15} fill="var(--color-warn)" stroke="var(--color-bg)"
      stroke-width=${scale} data-source="1" />
    <text x=${hs.at.xMm} y=${hs.at.yMm + LABEL_FONT_MM * 0.3} text-anchor="middle"
      font-size=${LABEL_FONT_MM * 0.85} font-weight="700" fill="var(--color-bg)"
      pointer-events="none">${hs.kind === 'heat-pump' ? 'HP' : 'B'}</text>
  </g>`;
}
