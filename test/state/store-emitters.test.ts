import { expect, test, vi } from 'vitest';
import { HeatingStore } from '../../src/state/store.ts';
import { DEFAULT_EMITTER_TYPE_ID } from '../../src/data/standard-emitters.ts';

function freshStore(): HeatingStore {
  return new HeatingStore({ save: vi.fn().mockResolvedValue(undefined) });
}

test('placing an emitter raises the room emitter output above zero', () => {
  const store = freshStore();
  const room = store.project.floors[0].rooms[0];
  const before = store.results().rooms.find((r) => r.roomId === room.id)!;
  expect(before.emitterOutputW).toBe(0);
  expect(before.undersized).toBe(true);

  store.addEmitter(0, room.id, DEFAULT_EMITTER_TYPE_ID, {
    xMm: room.rect.xMm + 100,
    yMm: room.rect.yMm + 100,
  });

  const after = store.results().rooms.find((r) => r.roomId === room.id)!;
  expect(after.emitterOutputW).toBeGreaterThan(0);
});

test('a large multiplier makes the room adequately sized', () => {
  const store = freshStore();
  const room = store.project.floors[0].rooms[0];
  const id = store.addEmitter(0, room.id, DEFAULT_EMITTER_TYPE_ID, {
    xMm: room.rect.xMm,
    yMm: room.rect.yMm,
  })!;
  // Oversize the emitter so output comfortably exceeds the room loss.
  store.updateEmitter(id, { countOrLengthOverride: 20 });
  const result = store.results().rooms.find((r) => r.roomId === room.id)!;
  expect(result.emitterOutputW).toBeGreaterThan(result.totalLossW);
  expect(result.undersized).toBe(false);
});

test('removeEmitter returns the room to undersized', () => {
  const store = freshStore();
  const room = store.project.floors[0].rooms[0];
  const id = store.addEmitter(0, room.id, DEFAULT_EMITTER_TYPE_ID, {
    xMm: 0,
    yMm: 0,
  })!;
  store.removeEmitter(id);
  const result = store.results().rooms.find((r) => r.roomId === room.id)!;
  expect(result.emitterOutputW).toBe(0);
  expect(result.undersized).toBe(true);
});

test('addZone records a region for the room', () => {
  const store = freshStore();
  const room = store.project.floors[0].rooms[0];
  const id = store.addZone(0, room.id, {
    xMm: 0,
    yMm: 0,
    wMm: 1000,
    hMm: 400,
  });
  expect(id).toBeTruthy();
  expect(store.project.floors[0].emitterZones).toHaveLength(1);
});
