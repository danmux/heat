/**
 * Wall ↔ line-segment decomposition and 1-D collinear overlap, all within
 * `EPSILON_MM`. A room wall is an axis-aligned line; its local position runs
 * 0..length from the west corner (horizontal walls) or north corner (vertical
 * walls), matching `Opening.offsetMm`.
 */
import type { Rect, WallSide } from '../types/geometry.ts';
import type { WallSegment } from '../types/rooms.ts';
import { EPSILON_MM } from '../constants/standards.ts';
import { left, right, top, bottom } from './rect.ts';

/** A wall expressed as a line in floor coordinates. */
export interface WallLine {
  orientation: 'h' | 'v';
  /** Constant coordinate: y for horizontal walls, x for vertical. */
  constMm: number;
  /** Variable-axis extent (absolute coords): from < to. */
  fromMm: number;
  toMm: number;
  lengthMm: number;
}

/** The opposing wall on a neighbour that could be collinear with `side`. */
export function facingSide(side: WallSide): WallSide {
  switch (side) {
    case 'north':
      return 'south';
    case 'south':
      return 'north';
    case 'east':
      return 'west';
    case 'west':
      return 'east';
  }
}

/** Build the line for one wall of a rectangular room. */
export function wallLine(rect: Rect, side: WallSide): WallLine {
  switch (side) {
    case 'north':
      return horiz(top(rect), left(rect), right(rect));
    case 'south':
      return horiz(bottom(rect), left(rect), right(rect));
    case 'west':
      return vert(left(rect), top(rect), bottom(rect));
    case 'east':
      return vert(right(rect), top(rect), bottom(rect));
  }
}

function horiz(y: number, x0: number, x1: number): WallLine {
  return {
    orientation: 'h',
    constMm: y,
    fromMm: x0,
    toMm: x1,
    lengthMm: x1 - x0,
  };
}
function vert(x: number, y0: number, y1: number): WallLine {
  return {
    orientation: 'v',
    constMm: x,
    fromMm: y0,
    toMm: y1,
    lengthMm: y1 - y0,
  };
}

/** An overlap interval expressed in wall `a`'s local 0..length coordinates. */
export interface LocalOverlap {
  startMm: number;
  endMm: number;
}

/**
 * Collinear overlap of two walls, returned in `a`'s local coordinates, or
 * `undefined` when the walls aren't collinear or barely touch. Walls are
 * collinear when they share orientation and their constant coordinate matches
 * within epsilon.
 */
export function collinearOverlap(
  a: WallLine,
  b: WallLine,
): LocalOverlap | undefined {
  if (a.orientation !== b.orientation) return undefined;
  if (Math.abs(a.constMm - b.constMm) > EPSILON_MM) return undefined;
  const start = Math.max(a.fromMm, b.fromMm);
  const end = Math.min(a.toMm, b.toMm);
  if (end - start <= EPSILON_MM) return undefined;
  return { startMm: start - a.fromMm, endMm: end - a.fromMm };
}

/** A classified overlap carrying the neighbouring room id. */
export interface NeighbourOverlap extends LocalOverlap {
  adjacentRoomId: string;
}

/**
 * Cover `[0, lengthMm]` with ordered segments: overlap intervals become
 * `party` (carrying the neighbour id), gaps become `external`. Overlaps are
 * assumed non-self-overlapping (distinct neighbours rarely coincide); where
 * they do, the earlier-sorted one wins the interval.
 */
export function splitIntoSegments(
  lengthMm: number,
  overlaps: NeighbourOverlap[],
): WallSegment[] {
  const sorted = [...overlaps]
    .map((o) => ({
      startMm: clamp(o.startMm, 0, lengthMm),
      endMm: clamp(o.endMm, 0, lengthMm),
      adjacentRoomId: o.adjacentRoomId,
    }))
    .filter((o) => o.endMm - o.startMm > EPSILON_MM)
    .sort((p, q) => p.startMm - q.startMm);

  const segments: WallSegment[] = [];
  let cursor = 0;
  for (const o of sorted) {
    if (o.startMm < cursor - EPSILON_MM) {
      // Overlapping covers: trim to the cursor (earlier neighbour won).
      if (o.endMm <= cursor + EPSILON_MM) continue;
      o.startMm = cursor;
    }
    if (o.startMm - cursor > EPSILON_MM) {
      segments.push({
        startMm: cursor,
        endMm: o.startMm,
        exposure: 'external',
      });
    }
    segments.push({
      startMm: o.startMm,
      endMm: o.endMm,
      exposure: 'party',
      adjacentRoomId: o.adjacentRoomId,
    });
    cursor = o.endMm;
  }
  if (lengthMm - cursor > EPSILON_MM) {
    segments.push({ startMm: cursor, endMm: lengthMm, exposure: 'external' });
  }
  if (segments.length === 0) {
    segments.push({ startMm: 0, endMm: lengthMm, exposure: 'external' });
  }
  return segments;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(Math.max(v, lo), hi);
}
