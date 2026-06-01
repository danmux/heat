import { expect, test } from 'vitest';
import {
  collinearOverlap,
  facingSide,
  splitIntoSegments,
  wallLine,
  type NeighbourOverlap,
} from '../../src/geometry/segments.ts';

const rect = { xMm: 0, yMm: 0, wMm: 4000, hMm: 3000 };

test('facingSide pairs opposing walls', () => {
  expect(facingSide('north')).toBe('south');
  expect(facingSide('east')).toBe('west');
});

test('wallLine parametrises each wall from its start corner', () => {
  const north = wallLine(rect, 'north');
  expect(north.orientation).toBe('h');
  expect(north.constMm).toBe(0);
  expect(north.lengthMm).toBe(4000);

  const east = wallLine(rect, 'east');
  expect(east.orientation).toBe('v');
  expect(east.constMm).toBe(4000);
  expect(east.lengthMm).toBe(3000);
});

test('collinearOverlap finds the shared interval in local coords', () => {
  // Two rooms sharing part of a vertical line at x = 4000.
  const a = wallLine({ xMm: 0, yMm: 0, wMm: 4000, hMm: 3000 }, 'east');
  const b = wallLine({ xMm: 4000, yMm: 1000, wMm: 3000, hMm: 3000 }, 'west');
  const ov = collinearOverlap(a, b);
  expect(ov).toEqual({ startMm: 1000, endMm: 3000 });
});

test('collinearOverlap rejects non-collinear or barely-touching walls', () => {
  const a = wallLine({ xMm: 0, yMm: 0, wMm: 4000, hMm: 3000 }, 'east');
  const offset = wallLine({ xMm: 4100, yMm: 0, wMm: 1000, hMm: 1000 }, 'west');
  expect(collinearOverlap(a, offset)).toBeUndefined();
});

test('splitIntoSegments fills gaps with external and covers [0,len]', () => {
  const overlaps: NeighbourOverlap[] = [
    { startMm: 1000, endMm: 3000, adjacentRoomId: 'r2' },
  ];
  const segs = splitIntoSegments(4000, overlaps);
  expect(segs).toEqual([
    { startMm: 0, endMm: 1000, exposure: 'external' },
    { startMm: 1000, endMm: 3000, exposure: 'party', adjacentRoomId: 'r2' },
    { startMm: 3000, endMm: 4000, exposure: 'external' },
  ]);
});

test('splitIntoSegments with no overlaps is a single external segment', () => {
  expect(splitIntoSegments(2000, [])).toEqual([
    { startMm: 0, endMm: 2000, exposure: 'external' },
  ]);
});
