/** Shared SVG viewport types/helpers for the floor-plan editor layers. */
import type { Point } from '../../types/geometry.ts';

/** An SVG viewBox in model (mm) coordinates. */
export interface ViewBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** A nominal stroke/font scale derived from the viewBox so marks stay legible. */
export function viewScale(vb: ViewBox): number {
  return Math.max(vb.w, vb.h) / 600;
}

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
