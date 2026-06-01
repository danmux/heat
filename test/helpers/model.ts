/** Test helpers for building deterministic model fragments (fixed ids). */
import type { Rect, WallSide } from '../../src/types/geometry.ts';
import { WALL_SIDES } from '../../src/types/geometry.ts';
import type { Construction } from '../../src/types/construction.ts';
import type {
  CeilingSpec,
  FloorSpec,
  Room,
  RoomType,
  Wall,
} from '../../src/types/rooms.ts';

export function wall(constructionId = 'wall', thicknessMm?: number): Wall {
  return { constructionId, thicknessMm, segments: [], openings: [] };
}

export function walls(constructionId = 'wall'): Record<WallSide, Wall> {
  const out = {} as Record<WallSide, Wall>;
  for (const side of WALL_SIDES) out[side] = wall(constructionId);
  return out;
}

export function ceiling(overrides: Partial<CeilingSpec> = {}): CeilingSpec {
  return {
    isExternalRoof: false,
    shape: 'flat',
    constructionId: 'ceiling',
    exposure: 'internal',
    ...overrides,
  };
}

export function floorSpec(overrides: Partial<FloorSpec> = {}): FloorSpec {
  return { constructionId: 'floor', exposure: 'external', ...overrides };
}

export function room(
  id: string,
  rect: Rect,
  overrides: Partial<Room> = {},
): Room {
  return {
    id,
    name: id,
    type: 'living' as RoomType,
    rect,
    wallHeightMm: 2400,
    walls: walls(),
    ceiling: ceiling(),
    floor: floorSpec(),
    ...overrides,
  };
}

/** A trivial construction with explicit surface resistances and one layer. */
export function construction(
  id: string,
  overrides: Partial<Construction> = {},
): Construction {
  return {
    id,
    name: id,
    kind: 'wall',
    buildUp: 'built-up',
    layers: [{ name: 'L', thicknessMm: 100, conductivityWmK: 0.04 }],
    surface: { insideM2KW: 0.13, outsideM2KW: 0.04 },
    isStandard: false,
    ...overrides,
  };
}
