/**
 * Grid layer (render helper). Draws a snap-grid background sized to the
 * viewBox. Returns an SVG `<g>` template composed by `heat-floor-plan` inside
 * its single `<svg>` — kept as a function (not a custom element) because an
 * HTML custom element cannot stand in for an SVG group.
 */
import { svg, type TemplateResult } from 'lit';
import type { ViewBox } from './viewbox.ts';
import { DEFAULT_GRID_MM } from '../../geometry/snapping.ts';
import { viewScale } from './viewbox.ts';

/** Render the grid lines covering the viewBox at a legible density. */
export function renderGridLayer(
  vb: ViewBox,
  gridMm = DEFAULT_GRID_MM,
): TemplateResult {
  // Coarsen the grid when zoomed out so we never draw thousands of lines.
  let step = gridMm;
  while (vb.w / step > 120 || vb.h / step > 120) step *= 5;

  const startX = Math.floor(vb.x / step) * step;
  const endX = vb.x + vb.w;
  const startY = Math.floor(vb.y / step) * step;
  const endY = vb.y + vb.h;
  const stroke = viewScale(vb) * 0.4;

  const lines: TemplateResult[] = [];
  for (let x = startX; x <= endX; x += step) {
    lines.push(
      svg`<line x1=${x} y1=${vb.y} x2=${x} y2=${endY} stroke="var(--color-grid)" stroke-width=${stroke} />`,
    );
  }
  for (let y = startY; y <= endY; y += step) {
    lines.push(
      svg`<line x1=${vb.x} y1=${y} x2=${endX} y2=${y} stroke="var(--color-grid)" stroke-width=${stroke} />`,
    );
  }
  return svg`<g class="grid-layer" pointer-events="none">${lines}</g>`;
}
