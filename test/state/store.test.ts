import { expect, test, vi } from 'vitest';
import { HeatingStore } from '../../src/state/store.ts';

test('setDesignConditions mutates the model and bumps the revision', () => {
  const store = new HeatingStore({
    save: vi.fn().mockResolvedValue(undefined),
  });
  const before = store.revision;
  store.setDesignConditions({ outdoorC: -10 });
  expect(store.project.design.outdoorC).toBe(-10);
  expect(store.revision).toBe(before + 1);
});

test('a mutation invalidates the results cache (recomputes loss)', () => {
  const store = new HeatingStore({
    save: vi.fn().mockResolvedValue(undefined),
  });
  const warmLoss = store.results().totalLossW;
  store.setDesignConditions({ outdoorC: -20 }); // much colder → larger ΔT
  const coldLoss = store.results().totalLossW;
  expect(coldLoss).toBeGreaterThan(warmLoss);
});

test('results are memoized between mutations (same object reference)', () => {
  const store = new HeatingStore({
    save: vi.fn().mockResolvedValue(undefined),
  });
  const a = store.results();
  const b = store.results();
  expect(a).toBe(b);
  store.setDesignConditions({ flowTempC: 50 });
  expect(store.results()).not.toBe(a);
});

test('a mutation schedules an autosave and flush persists it', async () => {
  const save = vi.fn().mockResolvedValue(undefined);
  const store = new HeatingStore({ save });
  store.setDesignConditions({ flowTempC: 55 });
  expect(store.autosave.status).toBe('dirty');
  await store.autosave.flush();
  expect(save).toHaveBeenCalledTimes(1);
  expect(save.mock.calls[0][0].design.flowTempC).toBe(55);
  expect(store.autosave.status).toBe('saved');
});

test('dispatches a change event on mutation', () => {
  const store = new HeatingStore({
    save: vi.fn().mockResolvedValue(undefined),
  });
  const listener = vi.fn();
  store.addEventListener('change', listener);
  store.renameProject('Renamed');
  expect(listener).toHaveBeenCalledOnce();
  expect(store.project.meta.name).toBe('Renamed');
});
