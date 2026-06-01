/**
 * Snapping helpers for the editor: grid snapping, projecting a point onto the
 * nearest room wall, and snapping to nearby points. Pure maths (no DOM).
 */
import type { Point, Rect, WallSide } from '../types/geometry.ts';
import { EPSILON_MM } from '../constants/standards.ts';
import { wallLine } from './segments.ts';

/** Default editor grid, mm. */
export const DEFAULT_GRID_MM = 50;

/** Snap a single value to the nearest multiple of `gridMm`. */
export function snapValue(v: number, gridMm = DEFAULT_GRID_MM): number {
  return Math.round(v / gridMm) * gridMm;
}

/** Snap a point to the grid. */
export function snapPoint(p: Point, gridMm = DEFAULT_GRID_MM): Point {
  return { xMm: snapValue(p.xMm, gridMm), yMm: snapValue(p.yMm, gridMm) };
}

/** Snap a rectangle's origin and size to the grid (keeps it non-degenerate). */
export function snapRect(r: Rect, gridMm = DEFAULT_GRID_MM): Rect {
  const x = snapValue(r.xMm, gridMm);
  const y = snapValue(r.yMm, gridMm);
  return {
    xMm: x,
    yMm: y,
    wMm: Math.max(gridMm, snapValue(r.wMm, gridMm)),
    hMm: Math.max(gridMm, snapValue(r.hMm, gridMm)),
  };
}

export interface WallProjection {
  side: WallSide;
  /** Position along the wall (mm from its start corner), clamped to the wall. */
  offsetMm: number;
  /** Perpendicular distance from the point to the wall line (mm). */
  distanceMm: number;
}

/**
 * Project a point onto the nearest of a room's four walls, returning the wall
 * side, the clamped offset along it, and the perpendicular distance. Used when
 * dragging an opening onto a wall.
 */
export function projectToNearestWall(rect: Rect, p: Point): WallProjection {
  const sides: WallSide[] = ['north', 'east', 'south', 'west'];
  let best: WallProjection | undefined;
  for (const side of sides) {
    const line = wallLine(rect, side);
    const along = line.orientation === 'h' ? p.xMm : p.yMm;
    const across = line.orientation === 'h' ? p.yMm : p.xMm;
    const offsetMm = clamp(along - line.fromMm, 0, line.lengthMm);
    const distanceMm = Math.abs(across - line.constMm);
    if (!best || distanceMm < best.distanceMm) {
      best = { side, offsetMm, distanceMm };
    }
  }
  // `best` is always set (four sides), but keep the type honest.
  return best ?? { side: 'north', offsetMm: 0, distanceMm: Infinity };
}

/** Nearest point in `candidates` to `p` within `radiusMm`, else undefined. */
export function snapToPoint<T extends Point>(
  p: Point,
  candidates: T[],
  radiusMm: number,
): T | undefined {
  let best: T | undefined;
  let bestDist = radiusMm + EPSILON_MM;
  for (const c of candidates) {
    const d = Math.hypot(c.xMm - p.xMm, c.yMm - p.yMm);
    if (d < bestDist) {
      bestDist = d;
      best = c;
    }
  }
  return best;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(Math.max(v, lo), hi);
}
