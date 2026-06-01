/**
 * Derived results. These are computed by `src/calc/aggregate.ts`, cached in
 * `src/state/results-cache.ts`, and are NEVER written back into the `Project`
 * or serialized — keeping YAML / IndexedDB and any future undo clean.
 */

export interface RoomResult {
  roomId: string;
  fabricLossW: number;
  ventLossW: number;
  totalLossW: number;
  achUsed: number;
  volumeM3: number;
  emitterOutputW: number;
  /** Emitter output below room loss → RED flag. */
  undersized: boolean;
  massFlowKgS: number;
}

export interface PipeResult {
  sectionId: string;
  idMm: number;
  lengthM: number;
  velocityMS: number;
  reynolds: number;
  frictionFactor: number;
  /** bar = pressureDropKpa / 100. */
  pressureDropKpa: number;
}

export interface SystemResult {
  totalLossW: number;
  primaryMassFlowKgS: number;
  rooms: RoomResult[];
  pipes: PipeResult[];
  worstPathDropKpa: number;
}
