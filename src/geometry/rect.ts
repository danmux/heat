/**
 * Pure axis-aligned rectangle maths. All inputs are in mm; areas are returned
 * in m² via `mm2ToM2`. Comparisons use `EPSILON_MM`; never use `===` on coords.
 */
import type { Point, Rect } from '../types/geometry.ts';
import { EPSILON_MM } from '../constants/standards.ts';
import { mm2ToM2 } from '../constants/units.ts';

export const left = (r: Rect): number => r.xMm;
export const right = (r: Rect): number => r.xMm + r.wMm;
export const top = (r: Rect): number => r.yMm;
export const bottom = (r: Rect): number => r.yMm + r.hMm;

/** Area of a rectangle in m². */
export function areaM2(r: Rect): number {
  return mm2ToM2(r.wMm * r.hMm);
}

/** Does the rectangle contain the point (inclusive, within epsilon)? */
export function contains(r: Rect, p: Point): boolean {
  return (
    p.xMm >= left(r) - EPSILON_MM &&
    p.xMm <= right(r) + EPSILON_MM &&
    p.yMm >= top(r) - EPSILON_MM &&
    p.yMm <= bottom(r) + EPSILON_MM
  );
}

/** Do two rectangles overlap with positive area (beyond epsilon)? */
export function overlaps(a: Rect, b: Rect): boolean {
  return (
    left(a) < right(b) - EPSILON_MM &&
    right(a) > left(b) + EPSILON_MM &&
    top(a) < bottom(b) - EPSILON_MM &&
    bottom(a) > top(b) + EPSILON_MM
  );
}

/** Intersection rectangle of two rects, or undefined if they don't overlap. */
export function intersection(a: Rect, b: Rect): Rect | undefined {
  const x0 = Math.max(left(a), left(b));
  const y0 = Math.max(top(a), top(b));
  const x1 = Math.min(right(a), right(b));
  const y1 = Math.min(bottom(a), bottom(b));
  if (x1 - x0 <= EPSILON_MM || y1 - y0 <= EPSILON_MM) return undefined;
  return { xMm: x0, yMm: y0, wMm: x1 - x0, hMm: y1 - y0 };
}

/**
 * Area of `target` that is NOT covered by any rectangle in `covers`, in m².
 *
 * Uses coordinate compression: the union of all x- and y- boundaries cuts the
 * plane into cells; a cell counts if its centre lies inside `target` and inside
 * no cover. Exact for axis-aligned rectangles with arbitrary overlap.
 */
export function uncoveredAreaM2(target: Rect, covers: Rect[]): number {
  const relevant = covers.filter((c) => overlaps(target, c));
  if (relevant.length === 0) return areaM2(target);

  const xs = uniqueSorted([
    left(target),
    right(target),
    ...relevant.flatMap((c) => [left(c), right(c)]),
  ]);
  const ys = uniqueSorted([
    top(target),
    bottom(target),
    ...relevant.flatMap((c) => [top(c), bottom(c)]),
  ]);

  let uncoveredMm2 = 0;
  for (let i = 0; i < xs.length - 1; i++) {
    const cx = (xs[i] + xs[i + 1]) / 2;
    const cw = xs[i + 1] - xs[i];
    if (cx < left(target) || cx > right(target)) continue;
    for (let j = 0; j < ys.length - 1; j++) {
      const cy = (ys[j] + ys[j + 1]) / 2;
      const ch = ys[j + 1] - ys[j];
      if (cy < top(target) || cy > bottom(target)) continue;
      const centre: Point = { xMm: cx, yMm: cy };
      const covered = relevant.some((c) => contains(c, centre));
      if (!covered) uncoveredMm2 += cw * ch;
    }
  }
  return mm2ToM2(uncoveredMm2);
}

function uniqueSorted(values: number[]): number[] {
  const sorted = [...values].sort((a, b) => a - b);
  const out: number[] = [];
  for (const v of sorted) {
    if (out.length === 0 || Math.abs(v - out[out.length - 1]) > EPSILON_MM) {
      out.push(v);
    }
  }
  return out;
}
