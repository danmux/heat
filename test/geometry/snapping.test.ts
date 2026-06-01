import { expect, test } from 'vitest';
import type { Rect } from '../../src/types/geometry.ts';
import {
  collectEdges,
  snapPointToEdges,
  snapRectToEdges,
  snapToCandidate,
} from '../../src/geometry/snapping.ts';

const rect = (xMm: number, yMm: number, wMm: number, hMm: number): Rect => ({
  xMm,
  yMm,
  wMm,
  hMm,
});

test('collectEdges gathers left/right and top/bottom of each rect', () => {
  const edges = collectEdges([rect(0, 0, 4000, 3000)]);
  expect(edges.xs).toEqual([0, 4000]);
  expect(edges.ys).toEqual([0, 3000]);
});

test('snapToCandidate prefers a near edge, else falls back to the grid', () => {
  // 4040 is within threshold of the edge 4000 → snaps to 4000.
  expect(snapToCandidate(4040, [4000], 50, 100)).toBe(4000);
  // 4300 is beyond threshold → grid snap (nearest 50).
  expect(snapToCandidate(4310, [4000], 50, 100)).toBe(4300);
});

test('snapPointToEdges snaps each axis independently', () => {
  const edges = collectEdges([rect(4000, 1000, 3000, 2000)]);
  const p = snapPointToEdges({ xMm: 3980, yMm: 1020 }, edges, 50, 100);
  expect(p.xMm).toBe(4000);
  expect(p.yMm).toBe(1000);
});

test('snapRectToEdges aligns a moved room flush to a neighbour, keeping size', () => {
  // Neighbour occupies x ∈ [4000, 7000]. A 4000-wide room dragged so its right
  // edge (3970) is near the neighbour's left edge (4000) snaps flush.
  const edges = collectEdges([rect(4000, 0, 3000, 3000)]);
  const moved = rect(-30, 10, 4000, 3000); // right edge at 3970
  const snapped = snapRectToEdges(moved, edges, 50, 100);
  expect(snapped.xMm + snapped.wMm).toBe(4000); // right edge flush to neighbour
  expect(snapped.wMm).toBe(4000); // size preserved
});
