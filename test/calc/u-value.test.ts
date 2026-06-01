import { expect, test } from 'vitest';
import { uValue } from '../../src/calc/u-value.ts';
import { construction } from '../helpers/model.ts';

test('U = 1 / (Rsi + Σ t/λ + Rso)', () => {
  // 100 mm of λ=0.04 insulation, Rsi 0.13, Rso 0.04.
  // R = 0.13 + 0.1/0.04 + 0.04 = 2.67 → U ≈ 0.3745.
  const c = construction('insul');
  expect(uValue(c)).toBeCloseTo(1 / 2.67, 4);
});

test('fixedUValue short-circuits the build-up', () => {
  const window = construction('win', { layers: [], fixedUValue: 1.4 });
  expect(uValue(window)).toBe(1.4);
});

test('solid construction honours a per-wall thickness override', () => {
  const solid = construction('brick', {
    buildUp: 'solid',
    layers: [{ name: 'Brick', thicknessMm: 100, conductivityWmK: 1.0 }],
    surface: { insideM2KW: 0.12, outsideM2KW: 0.06 },
  });
  // Default 100 mm: R = 0.12 + 0.1 + 0.06 = 0.28 → U ≈ 3.571.
  expect(uValue(solid)).toBeCloseTo(1 / 0.28, 4);
  // Override 200 mm: R = 0.12 + 0.2 + 0.06 = 0.38 → U ≈ 2.632.
  expect(uValue(solid, 200)).toBeCloseTo(1 / 0.38, 4);
});

test('thickness override is ignored for built-up constructions', () => {
  const builtUp = construction('cavity', { buildUp: 'built-up' });
  expect(uValue(builtUp, 999)).toBeCloseTo(uValue(builtUp), 6);
});
