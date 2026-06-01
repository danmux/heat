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

/** Candidate edge coordinates (vertical xs, horizontal ys) of a set of rects. */
export interface SnapEdges {
  xs: number[];
  ys: number[];
}

/** Collect the left/right (xs) and top/bottom (ys) edges of the rectangles. */
export function collectEdges(rects: Rect[]): SnapEdges {
  const xs: number[] = [];
  const ys: number[] = [];
  for (const r of rects) {
    xs.push(r.xMm, r.xMm + r.wMm);
    ys.push(r.yMm, r.yMm + r.hMm);
  }
  return { xs, ys };
}

/** Nearest candidate to `value` within `thresholdMm`, else undefined. */
function nearestCandidate(
  value: number,
  candidates: number[],
  thresholdMm: number,
): number | undefined {
  let best: number | undefined;
  let bestDist = thresholdMm + EPSILON_MM;
  for (const c of candidates) {
    const d = Math.abs(c - value);
    if (d < bestDist) {
      bestDist = d;
      best = c;
    }
  }
  return best;
}

/** Snap a value to the nearest candidate edge within threshold, else the grid. */
export function snapToCandidate(
  value: number,
  candidates: number[],
  gridMm = DEFAULT_GRID_MM,
  thresholdMm = DEFAULT_GRID_MM,
): number {
  return (
    nearestCandidate(value, candidates, thresholdMm) ?? snapValue(value, gridMm)
  );
}

/**
 * Snap a point to nearby rectangle edges (so a room aligns flush with its
 * neighbours), falling back to the grid on each axis independently.
 */
export function snapPointToEdges(
  p: Point,
  edges: SnapEdges,
  gridMm = DEFAULT_GRID_MM,
  thresholdMm = DEFAULT_GRID_MM,
): Point {
  return {
    xMm: snapToCandidate(p.xMm, edges.xs, gridMm, thresholdMm),
    yMm: snapToCandidate(p.yMm, edges.ys, gridMm, thresholdMm),
  };
}

/**
 * Snap a rectangle to nearby edges by aligning whichever of its left/right
 * (and top/bottom) edges is closest to a neighbour edge — keeping its size —
 * falling back to grid-snapping the origin per axis. Used while moving a room.
 */
export function snapRectToEdges(
  r: Rect,
  edges: SnapEdges,
  gridMm = DEFAULT_GRID_MM,
  thresholdMm = DEFAULT_GRID_MM,
): Rect {
  const xMm = snapAlongAxis(r.xMm, r.wMm, edges.xs, gridMm, thresholdMm);
  const yMm = snapAlongAxis(r.yMm, r.hMm, edges.ys, gridMm, thresholdMm);
  return { xMm, yMm, wMm: r.wMm, hMm: r.hMm };
}

/** Return the snapped origin for one axis (near edge wins; else grid). */
function snapAlongAxis(
  origin: number,
  size: number,
  candidates: number[],
  gridMm: number,
  thresholdMm: number,
): number {
  const near = nearestCandidate(origin, candidates, thresholdMm);
  const far = nearestCandidate(origin + size, candidates, thresholdMm);
  if (
    near !== undefined &&
    (far === undefined ||
      Math.abs(near - origin) <= Math.abs(far - (origin + size)))
  ) {
    return near;
  }
  if (far !== undefined) return far - size;
  return snapValue(origin, gridMm);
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
