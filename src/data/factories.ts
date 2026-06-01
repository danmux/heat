/**
 * Factories for new model objects, seeded with sane defaults and the standard
 * library ids. Used by `emptyProject` and by the store's mutation methods so
 * new rooms/floors are always well-formed (every wall has a construction, etc).
 */
import type { Rect, WallSide } from '../types/geometry.ts';
import { WALL_SIDES } from '../types/geometry.ts';
import type {
  CeilingSpec,
  Floor,
  FloorSpec,
  Room,
  RoomType,
  Wall,
} from '../types/rooms.ts';
import { newId } from '../utils/id.ts';
import {
  DEFAULT_CEILING_CONSTRUCTION_ID,
  DEFAULT_FLOOR_CONSTRUCTION_ID,
  DEFAULT_WALL_CONSTRUCTION_ID,
} from './standard-constructions.ts';
import { DEFAULT_ROOM_TYPE } from './room-type-defaults.ts';
import {
  DEFAULT_FLOOR_TO_FLOOR_MM,
  DEFAULT_WALL_HEIGHT_MM,
} from '../constants/standards.ts';

function newWall(): Wall {
  return {
    constructionId: DEFAULT_WALL_CONSTRUCTION_ID,
    segments: [],
    openings: [],
  };
}

function newWalls(): Record<WallSide, Wall> {
  const walls = {} as Record<WallSide, Wall>;
  for (const side of WALL_SIDES) walls[side] = newWall();
  return walls;
}

function newCeiling(): CeilingSpec {
  return {
    isExternalRoof: false,
    shape: 'flat',
    constructionId: DEFAULT_CEILING_CONSTRUCTION_ID,
    exposure: 'internal',
  };
}

function newFloorSpec(): FloorSpec {
  return {
    constructionId: DEFAULT_FLOOR_CONSTRUCTION_ID,
    exposure: 'external',
  };
}

/** Create a new room of the given rectangle and (optionally) name/type. */
export function newRoom(
  rect: Rect,
  opts: { name?: string; type?: RoomType } = {},
): Room {
  return {
    id: newId(),
    name: opts.name ?? 'Room',
    type: opts.type ?? DEFAULT_ROOM_TYPE,
    rect,
    wallHeightMm: DEFAULT_WALL_HEIGHT_MM,
    walls: newWalls(),
    ceiling: newCeiling(),
    floor: newFloorSpec(),
  };
}

/** Create a new (empty) floor at the given level. */
export function newFloor(level: number, name?: string): Floor {
  return {
    id: newId(),
    name: name ?? defaultFloorName(level),
    level,
    floorToFloorMm: DEFAULT_FLOOR_TO_FLOOR_MM,
    rooms: [],
    emitters: [],
    emitterZones: [],
  };
}

/** Conventional UK floor names by level. */
export function defaultFloorName(level: number): string {
  switch (level) {
    case 0:
      return 'Ground';
    case 1:
      return 'First';
    case 2:
      return 'Second';
    case 3:
      return 'Third';
    default:
      return level < 0 ? `Basement ${-level}` : `Level ${level}`;
  }
}
