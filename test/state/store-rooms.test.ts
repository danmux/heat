import { expect, test, vi } from 'vitest';
import { HeatingStore } from '../../src/state/store.ts';

function freshStore(): HeatingStore {
  return new HeatingStore({ save: vi.fn().mockResolvedValue(undefined) });
}

test('addRoom appends a room to the target floor', () => {
  const store = freshStore();
  const ground = store.project.floors[0];
  const before = ground.rooms.length;
  const id = store.addRoom(
    0,
    { xMm: 0, yMm: 0, wMm: 5000, hMm: 4000 },
    {
      name: 'Kitchen',
      type: 'kitchen',
    },
  );
  expect(id).toBeTruthy();
  expect(ground.rooms.length).toBe(before + 1);
  const room = ground.rooms.find((r) => r.id === id)!;
  expect(room.name).toBe('Kitchen');
  expect(room.type).toBe('kitchen');
  expect(room.rect.wMm).toBe(5000);
});

test('addRoom on a missing floor is a no-op returning undefined', () => {
  const store = freshStore();
  expect(store.addRoom(99, { xMm: 0, yMm: 0, wMm: 1, hMm: 1 })).toBeUndefined();
});

test('updateRoom patches scalar fields', () => {
  const store = freshStore();
  const id = store.project.floors[0].rooms[0].id;
  store.updateRoom(id, { name: 'Renamed', wallHeightMm: 2600 });
  const room = store.project.floors[0].rooms[0];
  expect(room.name).toBe('Renamed');
  expect(room.wallHeightMm).toBe(2600);
});

test('removeRoom deletes the room', () => {
  const store = freshStore();
  const id = store.project.floors[0].rooms[0].id;
  store.removeRoom(id);
  expect(
    store.project.floors[0].rooms.find((r) => r.id === id),
  ).toBeUndefined();
});

test('addFloor stacks a new level above the current top', () => {
  const store = freshStore();
  const id = store.addFloor();
  const floor = store.project.floors.find((f) => f.id === id)!;
  expect(floor.level).toBe(1);
  expect(store.project.floors).toHaveLength(2);
});
