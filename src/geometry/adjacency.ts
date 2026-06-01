/**
 * Room-to-room wall classification. For a given wall, finds the collinear
 * overlap with every other room on the same floor and produces an ordered
 * `WallSegment[]` covering the whole wall: overlaps are `party`, gaps are
 * `external`. (v1 treats all same-floor neighbours as `party`; the distinction
 * from `internal` is cosmetic until unheated spaces are modelled — doc 05.)
 */
import type { Room } from '../types/rooms.ts';
import type { WallSegment } from '../types/rooms.ts';
import type { WallSide } from '../types/geometry.ts';
import { WALL_SIDES } from '../types/geometry.ts';
import {
  collinearOverlap,
  facingSide,
  splitIntoSegments,
  wallLine,
  type NeighbourOverlap,
} from './segments.ts';

/** Classify one wall of `room` against the `others` on the same floor. */
export function classifyWall(
  room: Room,
  side: WallSide,
  others: Room[],
): WallSegment[] {
  const wall = wallLine(room.rect, side);
  const overlaps: NeighbourOverlap[] = [];
  for (const other of others) {
    if (other.id === room.id) continue;
    const neighbourWall = wallLine(other.rect, facingSide(side));
    const ov = collinearOverlap(wall, neighbourWall);
    if (ov) overlaps.push({ ...ov, adjacentRoomId: other.id });
  }
  return splitIntoSegments(wall.lengthMm, overlaps);
}

/** Classify all four walls of `room`, returning the per-side segment map. */
export function classifyRoomWalls(
  room: Room,
  others: Room[],
): Record<WallSide, WallSegment[]> {
  const out = {} as Record<WallSide, WallSegment[]>;
  for (const side of WALL_SIDES) {
    out[side] = classifyWall(room, side, others);
  }
  return out;
}
