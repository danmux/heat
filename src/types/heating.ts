/**
 * Domain model for a low-temperature heating system.
 *
 * These types describe the problem space (rooms, emitters, the system as a
 * whole) so the UI and the calculation layer share one vocabulary. The calc
 * functions that consume them live in `src/utils/` and are intentionally left
 * as stubs for now.
 */

/** Type of heat emitter installed in a room. */
export type EmitterKind = 'radiator' | 'underfloor' | 'fan-coil';

/** A single emitter and the assumptions used to size it. */
export interface Emitter {
  kind: EmitterKind;
  /** Rated output in watts at the manufacturer's reference delta-T (usually 50K). */
  ratedOutputW: number;
  /** Reference delta-T (K) at which `ratedOutputW` is quoted. */
  ratedDeltaT: number;
}

/** A heated space with its fabric and design conditions. */
export interface Room {
  id: string;
  name: string;
  /** Floor area in m². */
  floorAreaM2: number;
  /** Design internal temperature in °C. */
  targetTempC: number;
  /** Steady-state heat loss in watts (computed, or entered directly). */
  heatLossW?: number;
  emitters: Emitter[];
}

/** Whole-system design parameters for a low-temperature setup. */
export interface HeatingSystem {
  /** Flow temperature in °C — kept low (typically 35–55) for heat pumps. */
  flowTempC: number;
  /** Return temperature in °C. */
  returnTempC: number;
  /** Outdoor design temperature in °C. */
  designOutdoorTempC: number;
  rooms: Room[];
}

/** A sensible empty starting point for a new design. */
export const emptySystem: HeatingSystem = {
  flowTempC: 45,
  returnTempC: 40,
  designOutdoorTempC: -3,
  rooms: [],
};
