import { expect, test } from 'vitest';
import type { Floor } from '../../src/types/rooms.ts';
import { ceilingExposure, floorExposure } from '../../src/geometry/exposure.ts';
import { room, ceiling } from '../helpers/model.ts';

function floor(level: number, rooms: Floor['rooms']): Floor {
  return {
    id: `f${level}`,
    name: `L${level}`,
    level,
    floorToFloorMm: 2700,
    rooms,
    emitters: [],
    emitterZones: [],
  };
}

test('ground floor (nothing below) is externally exposed', () => {
  const r = room('a', { xMm: 0, yMm: 0, wMm: 4000, hMm: 3000 });
  const res = floorExposure(r, undefined);
  expect(res.exposure).toBe('external');
  expect(res.exposedAreaM2).toBeCloseTo(12, 6);
});

test('a fully-covered ceiling is internal', () => {
  const r = room('a', { xMm: 0, yMm: 0, wMm: 4000, hMm: 3000 });
  const above = floor(1, [
    room('up', { xMm: 0, yMm: 0, wMm: 4000, hMm: 3000 }),
  ]);
  const res = ceilingExposure(r, above);
  expect(res.exposure).toBe('internal');
  expect(res.exposedAreaM2).toBe(0);
});

test('a partially-covered ceiling exposes the uncovered area', () => {
  const r = room('a', { xMm: 0, yMm: 0, wMm: 4000, hMm: 3000 }); // 12 m²
  // Room above covers only the left 2 m of the 4 m width → 6 m² covered.
  const above = floor(1, [
    room('up', { xMm: 0, yMm: 0, wMm: 2000, hMm: 3000 }),
  ]);
  const res = ceilingExposure(r, above);
  expect(res.exposure).toBe('external');
  expect(res.exposedAreaM2).toBeCloseTo(6, 6);
});

test('an explicitly-marked external roof is always external', () => {
  const r = room(
    'a',
    { xMm: 0, yMm: 0, wMm: 4000, hMm: 3000 },
    {
      ceiling: ceiling({ isExternalRoof: true }),
    },
  );
  // Even with a full room above, the roof flag forces external exposure.
  const above = floor(1, [
    room('up', { xMm: 0, yMm: 0, wMm: 4000, hMm: 3000 }),
  ]);
  const res = ceilingExposure(r, above);
  expect(res.exposure).toBe('external');
  expect(res.exposedAreaM2).toBeCloseTo(12, 6);
});
