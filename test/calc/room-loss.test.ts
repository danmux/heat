import { expect, test } from 'vitest';
import type { Construction } from '../../src/types/construction.ts';
import type { DesignConditions } from '../../src/types/project.ts';
import { roomLoss } from '../../src/calc/room-loss.ts';
import { uValue } from '../../src/calc/u-value.ts';
import { VENT_HEAT_FACTOR } from '../../src/constants/physics.ts';
import { room, construction } from '../helpers/model.ts';

const WALL = construction('wall');
const constructions = new Map<string, Construction>([
  ['wall', WALL],
  ['ceiling', construction('ceiling')],
  ['floor', construction('floor')],
]);

const design: DesignConditions = {
  indoorDefaultC: 21,
  outdoorC: -3,
  flowTempC: 45,
  returnTempC: 40,
  airPermeabilityM3hm2: 3.0,
};

test('room loss = fabric (external walls) + ventilation, hand-checked', () => {
  // 4 m × 3 m living room, 2.4 m high, only the east wall external.
  const r = room(
    'a',
    { xMm: 0, yMm: 0, wMm: 4000, hMm: 3000 },
    { type: 'living' },
  );
  r.walls.east.segments = [{ startMm: 0, endMm: 3000, exposure: 'external' }];
  for (const side of ['north', 'south', 'west'] as const) {
    const len = side === 'west' ? 3000 : 4000;
    r.walls[side].segments = [
      { startMm: 0, endMm: len, exposure: 'party', adjacentRoomId: 'x' },
    ];
  }

  const res = roomLoss(r, {
    constructions,
    design,
    ceilingExposedAreaM2: 0,
    floorExposedAreaM2: 0,
  });

  const deltaT = 24; // 21 − (−3)
  const fabric = uValue(WALL) * 7.2 * deltaT; // east wall only
  const volume = 12 * 2.4; // 28.8 m³
  const ach = 0.5; // living min, permeability 3 → 0.15 floored
  const vent = VENT_HEAT_FACTOR * ach * volume * deltaT;

  expect(res.achUsed).toBeCloseTo(0.5, 6);
  expect(res.volumeM3).toBeCloseTo(28.8, 6);
  expect(res.fabricLossW).toBeCloseTo(fabric, 4);
  expect(res.ventLossW).toBeCloseTo(vent, 4);
  expect(res.totalLossW).toBeCloseTo(fabric + vent, 4);
});
