/**
 * Floor & ceiling exposure across stacked floors. Stacking uses `Floor.level`.
 * A ceiling/floor is `external` where it is uncovered by a room above/below
 * (or explicitly marked an external roof); the truly-exposed area is computed
 * by rectangle overlap-subtraction so `calc/fabric-loss.ts` uses the exposed
 * area, not the whole footprint (doc 05).
 */
import type { ExposureKind } from '../types/geometry.ts';
import type { Floor, Room } from '../types/rooms.ts';
import { EPSILON_AREA_M2 } from '../constants/standards.ts';
import { areaM2, uncoveredAreaM2 } from './rect.ts';

export interface ExposureResult {
  exposure: ExposureKind;
  exposedAreaM2: number;
}

/** Ceiling exposure for `room`, given the floor directly above (if any). */
export function ceilingExposure(
  room: Room,
  floorAbove: Floor | undefined,
): ExposureResult {
  if (room.ceiling.isExternalRoof || !floorAbove) {
    return { exposure: 'external', exposedAreaM2: areaM2(room.rect) };
  }
  const uncovered = uncoveredAreaM2(
    room.rect,
    floorAbove.rooms.map((r) => r.rect),
  );
  return uncovered > EPSILON_AREA_M2
    ? { exposure: 'external', exposedAreaM2: uncovered }
    : { exposure: 'internal', exposedAreaM2: 0 };
}

/** Floor exposure for `room`, given the floor directly below (if any). */
export function floorExposure(
  room: Room,
  floorBelow: Floor | undefined,
): ExposureResult {
  if (!floorBelow) {
    // Ground floor (or nothing below) → exposed to ground/outside.
    return { exposure: 'external', exposedAreaM2: areaM2(room.rect) };
  }
  const uncovered = uncoveredAreaM2(
    room.rect,
    floorBelow.rooms.map((r) => r.rect),
  );
  return uncovered > EPSILON_AREA_M2
    ? { exposure: 'external', exposedAreaM2: uncovered }
    : { exposure: 'internal', exposedAreaM2: 0 };
}

/** The floor at `level + 1`, or undefined. */
export function floorAbove(floors: Floor[], level: number): Floor | undefined {
  return floors.find((f) => f.level === level + 1);
}

/** The floor at `level - 1`, or undefined. */
export function floorBelow(floors: Floor[], level: number): Floor | undefined {
  return floors.find((f) => f.level === level - 1);
}
