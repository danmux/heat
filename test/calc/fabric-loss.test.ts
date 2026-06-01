import { expect, test } from 'vitest';
import type { Construction } from '../../src/types/construction.ts';
import { fabricLossW, type FabricContext } from '../../src/calc/fabric-loss.ts';
import { uValue } from '../../src/calc/u-value.ts';
import { room, construction } from '../helpers/model.ts';

const WALL = construction('wall'); // U ≈ 0.3745
const WINDOW = construction('win', {
  kind: 'window',
  layers: [],
  fixedUValue: 1.4,
});
const constructions = new Map<string, Construction>([
  ['wall', WALL],
  ['win', WINDOW],
  ['ceiling', construction('ceiling')],
  ['floor', construction('floor')],
]);

const uWall = uValue(WALL);

/** A 4 m × 3 m room, 2.4 m high, with only the east wall external. */
function eastWallRoom() {
  const r = room('a', { xMm: 0, yMm: 0, wMm: 4000, hMm: 3000 });
  r.walls.east.segments = [{ startMm: 0, endMm: 3000, exposure: 'external' }];
  for (const side of ['north', 'south', 'west'] as const) {
    r.walls[side].segments = [
      {
        startMm: 0,
        endMm: side === 'north' || side === 'south' ? 4000 : 3000,
        exposure: 'party',
        adjacentRoomId: 'x',
      },
    ];
  }
  return r;
}

const baseCtx: Omit<FabricContext, 'constructions'> = {
  deltaT: 24,
  ceilingExposedAreaM2: 0,
  floorExposedAreaM2: 0,
};

test('only external wall segments contribute', () => {
  const r = eastWallRoom();
  const loss = fabricLossW(r, { ...baseCtx, constructions });
  // East wall: 3.0 m × 2.4 m = 7.2 m².
  expect(loss).toBeCloseTo(uWall * 7.2 * 24, 4);
});

test('opening area is subtracted from the host wall and added at its own U', () => {
  const r = eastWallRoom();
  r.walls.east.openings = [
    {
      id: 'w1',
      kind: 'window',
      side: 'east',
      offsetMm: 1000,
      widthMm: 1000,
      heightMm: 1000,
      constructionId: 'win',
    },
  ];
  const loss = fabricLossW(r, { ...baseCtx, constructions });
  const expected = uWall * (7.2 - 1.0) * 24 + 1.4 * 1.0 * 24;
  expect(loss).toBeCloseTo(expected, 4);
});

test('exposed ceiling/floor areas add their own loss', () => {
  const r = eastWallRoom();
  const loss = fabricLossW(r, {
    ...baseCtx,
    constructions,
    ceilingExposedAreaM2: 12,
    floorExposedAreaM2: 12,
  });
  const wall = uWall * 7.2 * 24;
  const ceilingFloor = uValue(construction('ceiling')) * 12 * 24 * 2;
  expect(loss).toBeCloseTo(wall + ceilingFloor, 4);
});
