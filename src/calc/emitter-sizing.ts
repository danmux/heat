/**
 * Low-ΔT emitter output correction (EN 442): `Q = Q_rated · (ΔT_actual /
 * ΔT_rated)^n`, with `ΔT_actual = meanWaterTemp − roomTemp` and
 * `meanWaterTemp = (flow + return) / 2`. A room is undersized when its summed
 * corrected output is below its loss.
 */
import type { EmitterType, PlacedEmitter } from '../types/emitters.ts';
import { RADIATOR_EXPONENT } from '../constants/standards.ts';

export interface SystemTemps {
  flowTempC: number;
  returnTempC: number;
}

/** Mean water temperature (°C) of the primary circuit. */
export function meanWaterTempC(system: SystemTemps): number {
  return (system.flowTempC + system.returnTempC) / 2;
}

/** Corrected output (W) of an emitter type at the given actual ΔT. */
export function correctedOutputW(
  type: EmitterType,
  actualDeltaT: number,
): number {
  if (actualDeltaT <= 0) return 0;
  const factor = (actualDeltaT / type.ratedDeltaT) ** RADIATOR_EXPONENT;
  return type.ratedOutputW * factor;
}

/**
 * Total corrected output (W) of the emitters placed in a room at the system
 * temperatures, for the room's target temperature.
 */
export function roomEmitterOutputW(
  placed: PlacedEmitter[],
  types: Map<string, EmitterType>,
  system: SystemTemps,
  roomTempC: number,
): number {
  const actualDeltaT = meanWaterTempC(system) - roomTempC;
  let total = 0;
  for (const emitter of placed) {
    const type = types.get(emitter.typeId);
    if (!type) continue;
    const multiplier = emitter.countOrLengthOverride ?? 1;
    total += correctedOutputW(type, actualDeltaT) * multiplier;
  }
  return total;
}
