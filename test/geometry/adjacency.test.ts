import { expect, test } from 'vitest';
import { classifyWall } from '../../src/geometry/adjacency.ts';
import { room } from '../helpers/model.ts';

test('a lone room has fully external walls', () => {
  const a = room('a', { xMm: 0, yMm: 0, wMm: 4000, hMm: 3000 });
  const segs = classifyWall(a, 'east', []);
  expect(segs).toEqual([{ startMm: 0, endMm: 3000, exposure: 'external' }]);
});

test('two abutting rooms share a full party wall', () => {
  const a = room('a', { xMm: 0, yMm: 0, wMm: 4000, hMm: 3000 });
  const b = room('b', { xMm: 4000, yMm: 0, wMm: 3000, hMm: 3000 });
  const segs = classifyWall(a, 'east', [b]);
  expect(segs).toEqual([
    { startMm: 0, endMm: 3000, exposure: 'party', adjacentRoomId: 'b' },
  ]);
});

test('a partially abutting neighbour splits the wall', () => {
  const a = room('a', { xMm: 0, yMm: 0, wMm: 4000, hMm: 3000 });
  // b touches a's east wall only over y ∈ [1000, 3000].
  const b = room('b', { xMm: 4000, yMm: 1000, wMm: 3000, hMm: 2000 });
  const segs = classifyWall(a, 'east', [b]);
  expect(segs).toEqual([
    { startMm: 0, endMm: 1000, exposure: 'external' },
    { startMm: 1000, endMm: 3000, exposure: 'party', adjacentRoomId: 'b' },
  ]);
});

test('two neighbours along one wall form a T/stacked split', () => {
  const a = room('a', { xMm: 0, yMm: 0, wMm: 2000, hMm: 4000 });
  const top = room('top', { xMm: 2000, yMm: 0, wMm: 2000, hMm: 1500 });
  const bot = room('bot', { xMm: 2000, yMm: 2500, wMm: 2000, hMm: 1500 });
  const segs = classifyWall(a, 'east', [top, bot]);
  expect(segs).toEqual([
    { startMm: 0, endMm: 1500, exposure: 'party', adjacentRoomId: 'top' },
    { startMm: 1500, endMm: 2500, exposure: 'external' },
    { startMm: 2500, endMm: 4000, exposure: 'party', adjacentRoomId: 'bot' },
  ]);
});
