/**
 * Primitive geometry types shared across the model.
 *
 * Everything is in millimetres (mm) and axis-aligned: rooms are rectangles, so
 * adjacency and exposure reduce to segment/rectangle overlap maths (see
 * `src/geometry/`). No polygon library is needed.
 */

/** A point in floor-plan coordinates (mm). */
export interface Point {
  xMm: number;
  yMm: number;
}

/** An axis-aligned rectangle in floor-plan coordinates (mm). */
export interface Rect {
  xMm: number;
  yMm: number;
  wMm: number;
  hMm: number;
}

/** The four walls of a rectangular room. */
export type WallSide = 'north' | 'east' | 'south' | 'west';

/** How a fabric element relates to the outside / neighbours. */
export type ExposureKind = 'external' | 'party' | 'internal';

/** All four wall sides, clockwise from the top. */
export const WALL_SIDES: readonly WallSide[] = [
  'north',
  'east',
  'south',
  'west',
];
