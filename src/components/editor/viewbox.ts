/** Shared SVG viewport types/helpers for the floor-plan editor layers. */
import type { Point } from '../../types/geometry.ts';

/** An SVG viewBox in model (mm) coordinates. */
export interface ViewBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * A nominal scale (model units) for strokes/handles/hit-areas, derived from the
 * viewBox so they stay a roughly constant size on screen regardless of zoom.
 */
export function viewScale(vb: ViewBox): number {
  return Math.max(vb.w, vb.h) / 600;
}

/**
 * Fixed model-space font size (mm) for plan text labels. Because it is in model
 * units (not derived from the viewBox), label text scales with the drawing as
 * you zoom — unlike strokes, which use {@link viewScale} to stay constant on
 * screen.
 */
export const LABEL_FONT_MM = 200;

/**
 * Fixed model-space sizes (mm) for plan glyphs (radiators, the heat-source
 * marker, pipe nodes). Like {@link LABEL_FONT_MM} these are in model units, so
 * the marks scale with the drawing as you zoom — a radiator grows as you zoom
 * in, matching the rooms it sits in. Only stroke widths, dashes and hit-areas
 * stay screen-constant via {@link viewScale}.
 */
export const EMITTER_W_MM = 1000;
export const EMITTER_H_MM = 300;
export const HEAT_SOURCE_MM = 360;
export const PIPE_NODE_R_MM = 60;

/** Convert a client (screen) point to model (mm) coordinates within an SVG. */
export function clientToModel(
  svg: SVGSVGElement,
  vb: ViewBox,
  clientX: number,
  clientY: number,
): Point {
  const rect = svg.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) {
    return { xMm: vb.x, yMm: vb.y };
  }
  const fx = (clientX - rect.left) / rect.width;
  const fy = (clientY - rect.top) / rect.height;
  return { xMm: vb.x + fx * vb.w, yMm: vb.y + fy * vb.h };
}
