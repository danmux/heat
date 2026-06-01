/**
 * Mass flow from heat duty: `m = Q / (c · ΔT_flowreturn)`, c = 4180 J/kgK.
 * To L/min, multiply by 60 (water ρ ≈ 1 kg/L) — see `utils/format.formatFlow`.
 */
import { SPECIFIC_HEAT_WATER } from '../constants/physics.ts';

/** Primary mass flow (kg/s) for the whole-house loss at the flow/return ΔT. */
export function primaryMassFlowKgS(
  totalLossW: number,
  deltaTflowReturn: number,
): number {
  if (deltaTflowReturn <= 0) return 0;
  return totalLossW / (SPECIFIC_HEAT_WATER * deltaTflowReturn);
}

/** Per-room mass flow (kg/s). */
export function roomMassFlowKgS(
  roomLossW: number,
  deltaTflowReturn: number,
): number {
  return primaryMassFlowKgS(roomLossW, deltaTflowReturn);
}
