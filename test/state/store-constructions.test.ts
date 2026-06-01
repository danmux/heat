import { expect, test, vi } from 'vitest';
import { HeatingStore } from '../../src/state/store.ts';

function freshStore(): HeatingStore {
  return new HeatingStore({ save: vi.fn().mockResolvedValue(undefined) });
}

test('the store classifies the seeded project on construction', () => {
  const store = freshStore();
  const room = store.project.floors[0].rooms[0];
  // Snapshot segments are populated (not the empty factory default).
  expect(room.walls.north.segments.length).toBeGreaterThan(0);
});

test('adding a room reclassifies the shared wall as party', () => {
  const store = freshStore();
  store.addRoom(
    0,
    { xMm: 4000, yMm: 0, wMm: 3000, hMm: 3000 },
    { name: 'Next' },
  );
  const east = store.project.floors[0].rooms[0].walls.east.segments;
  expect(east.some((s) => s.exposure === 'party')).toBe(true);
});

test('addOpening attaches a window to the chosen wall', () => {
  const store = freshStore();
  const roomId = store.project.floors[0].rooms[0].id;
  const id = store.addOpening(roomId, {
    kind: 'window',
    side: 'south',
    offsetMm: 500,
    widthMm: 1200,
    heightMm: 1200,
    constructionId: 'std-window-double-glazed',
  });
  expect(id).toBeTruthy();
  const south = store.project.floors[0].rooms[0].walls.south.openings;
  expect(south).toHaveLength(1);
  expect(south[0].kind).toBe('window');
});

test('marking an external roof forces external ceiling exposure even when stacked', () => {
  const store = freshStore();
  store.addFloor(); // upper floor, level 1 (empty → ground ceiling stays external)
  const roomId = store.project.floors[0].rooms[0].id;
  store.setCeiling(roomId, { isExternalRoof: true });
  expect(store.project.floors[0].rooms[0].ceiling.exposure).toBe('external');
});

test('setWallConstruction updates the wall and its solid thickness', () => {
  const store = freshStore();
  const roomId = store.project.floors[0].rooms[0].id;
  store.setWallConstruction(roomId, 'north', 'std-wall-stone', 500);
  const wall = store.project.floors[0].rooms[0].walls.north;
  expect(wall.constructionId).toBe('std-wall-stone');
  expect(wall.thicknessMm).toBe(500);
});

test('each wall holds its own construction independently', () => {
  const store = freshStore();
  const roomId = store.project.floors[0].rooms[0].id;
  store.setWallConstruction(roomId, 'north', 'std-wall-stone', 500);
  store.setWallConstruction(roomId, 'east', 'std-window-triple-glazed');
  const walls = store.project.floors[0].rooms[0].walls;
  expect(walls.north.constructionId).toBe('std-wall-stone');
  expect(walls.north.thicknessMm).toBe(500);
  expect(walls.east.constructionId).toBe('std-window-triple-glazed');
  // The untouched walls keep the default and are not affected.
  expect(walls.south.constructionId).toBe('std-wall-solid-brick-single');
  expect(walls.west.constructionId).toBe('std-wall-solid-brick-single');
});
