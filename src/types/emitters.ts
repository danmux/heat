/**
 * Emitters: a library of types (radiators, UFH circuits) plus instances
 * placed on the plan. Output is ΔT-corrected in `src/calc/emitter-sizing.ts`.
 */
import type { Point, Rect } from './geometry.ts';

export type EmitterKind = 'radiator' | 'aluminium' | 'underfloor' | 'fan-coil';

export interface EmitterType {
  id: string;
  name: string;
  kind: EmitterKind;
  ratedOutputW: number;
  /** Rating ΔT (K), usually 50 per EN 442. */
  ratedDeltaT: number;
  isStandard: boolean;
}

export interface PlacedEmitter {
  id: string;
  typeId: string;
  roomId: string;
  at: Point;
  /** e.g. UFH circuit length, or a radiator multiplier. */
  countOrLengthOverride?: number;
  /** Explicit attach point into the pipe graph. */
  pipeNodeId?: string;
}

/** A region earmarked for a future emitter (no output yet). */
export interface EmitterZone {
  id: string;
  roomId: string;
  rect: Rect;
  note?: string;
}
