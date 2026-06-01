import { expect, test } from 'vitest';
import { classifyProject } from '../../src/geometry/classify.ts';
import { emptyProject } from '../../src/data/empty-project.ts';
import { newFloor, newRoom } from '../../src/data/factories.ts';
import type { WallSide } from '../../src/types/geometry.ts';

test('classifyProject fills wall segments covering each wall', () => {
  const project = emptyProject();
  classifyProject(project);
  const room = project.floors[0].rooms[0];
  for (const side of ['north', 'east', 'south', 'west'] as WallSide[]) {
    const segs = room.walls[side].segments;
    expect(segs.length).toBeGreaterThan(0);
    // A lone room: every wall is fully external.
    expect(segs[0].exposure).toBe('external');
  }
});

test('abutting rooms produce a party segment on the shared wall', () => {
  const project = emptyProject();
  const ground = project.floors[0];
  // Existing seeded room is 0,0,4000x3000. Add a neighbour to its east.
  ground.rooms.push(
    newRoom({ xMm: 4000, yMm: 0, wMm: 3000, hMm: 3000 }, { name: 'Next' }),
  );
  classifyProject(project);
  const east = ground.rooms[0].walls.east.segments;
  expect(east).toHaveLength(1);
  expect(east[0].exposure).toBe('party');
});

test('a stacked upper floor makes the ground ceiling internal', () => {
  const project = emptyProject();
  const upper = newFloor(1);
  upper.rooms.push(newRoom({ xMm: 0, yMm: 0, wMm: 4000, hMm: 3000 }));
  project.floors.push(upper);
  classifyProject(project);
  expect(project.floors[0].rooms[0].ceiling.exposure).toBe('internal');
  // The upper room's floor is covered by the ground room → internal.
  expect(project.floors[1].rooms[0].floor.exposure).toBe('internal');
});
