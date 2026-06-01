import { expect, test } from 'vitest';
import type { EmitterType, PlacedEmitter } from '../../src/types/emitters.ts';
import {
  correctedOutputW,
  meanWaterTempC,
  roomEmitterOutputW,
} from '../../src/calc/emitter-sizing.ts';

const rad: EmitterType = {
  id: 't1',
  name: 'rad',
  kind: 'radiator',
  ratedOutputW: 1000,
  ratedDeltaT: 50,
  isStandard: true,
};

test('meanWaterTemp is the flow/return average', () => {
  expect(meanWaterTempC({ flowTempC: 45, returnTempC: 40 })).toBe(42.5);
});

test('correctedOutputW applies (ΔT/50)^1.3', () => {
  // mean 42.5 − room 21 = 21.5 K → factor (21.5/50)^1.3.
  const factor = (21.5 / 50) ** 1.3;
  expect(correctedOutputW(rad, 21.5)).toBeCloseTo(1000 * factor, 4);
});

test('non-positive actual ΔT yields zero output', () => {
  expect(correctedOutputW(rad, 0)).toBe(0);
  expect(correctedOutputW(rad, -5)).toBe(0);
});

test('roomEmitterOutputW sums placed emitters with multipliers', () => {
  const types = new Map([[rad.id, rad]]);
  const placed: PlacedEmitter[] = [
    { id: 'e1', typeId: 't1', roomId: 'r1', at: { xMm: 0, yMm: 0 } },
    {
      id: 'e2',
      typeId: 't1',
      roomId: 'r1',
      at: { xMm: 0, yMm: 0 },
      countOrLengthOverride: 2,
    },
  ];
  const out = roomEmitterOutputW(
    placed,
    types,
    { flowTempC: 45, returnTempC: 40 },
    21,
  );
  const single = correctedOutputW(rad, 21.5);
  expect(out).toBeCloseTo(single * 3, 4);
});
