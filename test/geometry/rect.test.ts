import { expect, test } from 'vitest';
import type { Rect } from '../../src/types/geometry.ts';
import {
  areaM2,
  contains,
  intersection,
  overlaps,
  uncoveredAreaM2,
} from '../../src/geometry/rect.ts';

const r = (xMm: number, yMm: number, wMm: number, hMm: number): Rect => ({
  xMm,
  yMm,
  wMm,
  hMm,
});

test('areaM2 converts mm² to m²', () => {
  expect(areaM2(r(0, 0, 4000, 3000))).toBeCloseTo(12, 6);
});

test('contains is inclusive within epsilon', () => {
  const box = r(0, 0, 1000, 1000);
  expect(contains(box, { xMm: 500, yMm: 500 })).toBe(true);
  expect(contains(box, { xMm: 1000, yMm: 1000 })).toBe(true);
  expect(contains(box, { xMm: 1500, yMm: 500 })).toBe(false);
});

test('overlaps ignores edge-touching rectangles', () => {
  expect(overlaps(r(0, 0, 100, 100), r(100, 0, 100, 100))).toBe(false);
  expect(overlaps(r(0, 0, 100, 100), r(50, 0, 100, 100))).toBe(true);
});

test('intersection returns the overlap rect or undefined', () => {
  expect(intersection(r(0, 0, 100, 100), r(50, 50, 100, 100))).toEqual(
    r(50, 50, 50, 50),
  );
  expect(intersection(r(0, 0, 100, 100), r(200, 200, 50, 50))).toBeUndefined();
});

test('uncoveredAreaM2: full cover → 0, no cover → full area', () => {
  const target = r(0, 0, 2000, 2000); // 4 m²
  expect(uncoveredAreaM2(target, [])).toBeCloseTo(4, 6);
  expect(uncoveredAreaM2(target, [r(0, 0, 2000, 2000)])).toBeCloseTo(0, 6);
});

test('uncoveredAreaM2: partial cover subtracts exactly', () => {
  const target = r(0, 0, 2000, 2000); // 4 m²
  // Cover the left half (1m × 2m = 2 m²) → 2 m² uncovered.
  expect(uncoveredAreaM2(target, [r(0, 0, 1000, 2000)])).toBeCloseTo(2, 6);
});

test('uncoveredAreaM2: overlapping covers are not double-counted', () => {
  const target = r(0, 0, 2000, 2000); // 4 m²
  // Two covers that together blanket the whole target but overlap in the middle.
  const covered = uncoveredAreaM2(target, [
    r(0, 0, 1200, 2000),
    r(800, 0, 1200, 2000),
  ]);
  expect(covered).toBeCloseTo(0, 6);
});
