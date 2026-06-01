import { expect, test } from 'vitest';
import { estimateAch, ventLossW } from '../../src/calc/ventilation.ts';
import { VENT_HEAT_FACTOR } from '../../src/constants/physics.ts';
import { room } from '../helpers/model.ts';

test('living room: permeability/20 floored by min ACH (0.5)', () => {
  const living = room(
    'a',
    { xMm: 0, yMm: 0, wMm: 4000, hMm: 3000 },
    {
      type: 'living',
    },
  );
  // 3.0 / 20 = 0.15 → floored to room-type min 0.5.
  expect(estimateAch(living, 3.0)).toBeCloseTo(0.5, 6);
});

test('kitchen min ACH is clamped to the design cap (1.0)', () => {
  const kitchen = room(
    'a',
    { xMm: 0, yMm: 0, wMm: 4000, hMm: 3000 },
    {
      type: 'kitchen',
    },
  );
  expect(estimateAch(kitchen, 3.0)).toBeCloseTo(1.0, 6);
});

test('achOverride wins outright (no clamp)', () => {
  const r = room(
    'a',
    { xMm: 0, yMm: 0, wMm: 4000, hMm: 3000 },
    {
      achOverride: 2.5,
    },
  );
  expect(estimateAch(r, 3.0)).toBe(2.5);
});

test('ventLossW = 0.33 · ACH · V · ΔT', () => {
  expect(ventLossW(30, 0.5, 24)).toBeCloseTo(
    VENT_HEAT_FACTOR * 0.5 * 30 * 24,
    6,
  );
});
