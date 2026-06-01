import { expect, test } from 'vitest';
import {
  primaryMassFlowKgS,
  roomMassFlowKgS,
} from '../../src/calc/mass-flow.ts';
import { kgsToLpm } from '../../src/constants/units.ts';

test('m = Q / (c · ΔT) with c = 4180', () => {
  // 5000 W over a 5 K flow/return ΔT.
  expect(primaryMassFlowKgS(5000, 5)).toBeCloseTo(5000 / (4180 * 5), 8);
});

test('non-positive ΔT yields zero flow', () => {
  expect(primaryMassFlowKgS(5000, 0)).toBe(0);
});

test('room mass flow matches the primary formula', () => {
  expect(roomMassFlowKgS(1000, 5)).toBeCloseTo(1000 / (4180 * 5), 8);
});

test('kg/s → L/min uses ×60', () => {
  expect(kgsToLpm(0.2)).toBeCloseTo(12, 6);
});
