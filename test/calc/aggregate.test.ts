import { expect, test } from 'vitest';
import { computeProject, lossVsOutdoor } from '../../src/calc/aggregate.ts';
import { emptyProject } from '../../src/data/empty-project.ts';
import { newFloor, newRoom } from '../../src/data/factories.ts';

test('computeProject yields one room result with positive loss & flow', () => {
  const project = emptyProject();
  const result = computeProject(project);
  expect(result.rooms).toHaveLength(1);
  expect(result.totalLossW).toBeGreaterThan(0);
  expect(result.primaryMassFlowKgS).toBeGreaterThan(0);
  expect(result.pipes).toEqual([]);
  expect(result.worstPathDropKpa).toBe(0);
  // No emitters placed yet → undersized.
  expect(result.rooms[0].undersized).toBe(true);
});

test('lossVsOutdoor decreases as the outdoor temperature rises', () => {
  const project = emptyProject();
  const [cold, mild] = lossVsOutdoor(project, [-10, 10]);
  expect(cold.totalLossW).toBeGreaterThan(mild.totalLossW);
});

test('stacking rooms reduces loss vs. an offset (non-overlapping) upper floor', () => {
  const rect = { xMm: 0, yMm: 0, wMm: 4000, hMm: 3000 };

  const stacked = emptyProject();
  const upper = newFloor(1);
  upper.rooms.push(newRoom({ ...rect }, { name: 'Bedroom' }));
  stacked.floors.push(upper);

  const offset = emptyProject();
  const upperOffset = newFloor(1);
  // Shift the upper room clear of the ground room → no covered footprint.
  upperOffset.rooms.push(
    newRoom(
      { xMm: 10000, yMm: 10000, wMm: 4000, hMm: 3000 },
      { name: 'Bedroom' },
    ),
  );
  offset.floors.push(upperOffset);

  const stackedLoss = computeProject(stacked).totalLossW;
  const offsetLoss = computeProject(offset).totalLossW;
  // Stacking makes the ground ceiling / upper floor internal → less exposed fabric.
  expect(stackedLoss).toBeLessThan(offsetLoss);
});
