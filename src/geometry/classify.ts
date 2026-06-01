/**
 * Snapshot classification: writes auto-detected wall segments and floor/ceiling
 * exposure back onto the model so they persist and the editor can colour walls
 * by exposure. `calc/aggregate.ts` re-derives the same classification when
 * computing results, so the snapshot is purely for rendering/serialization.
 */
import type { Project } from '../types/project.ts';
import { WALL_SIDES } from '../types/geometry.ts';
import { classifyWall } from './adjacency.ts';
import {
  ceilingExposure,
  floorAbove,
  floorBelow,
  floorExposure,
} from './exposure.ts';

/** Recompute and store wall segments + floor/ceiling exposure for every room. */
export function classifyProject(project: Project): void {
  for (const floor of project.floors) {
    const above = floorAbove(project.floors, floor.level);
    const below = floorBelow(project.floors, floor.level);
    for (const room of floor.rooms) {
      for (const side of WALL_SIDES) {
        room.walls[side].segments = classifyWall(room, side, floor.rooms);
      }
      room.ceiling.exposure = ceilingExposure(room, above).exposure;
      room.floor.exposure = floorExposure(room, below).exposure;
    }
  }
}
