/**
 * Physical constants used by the calculation engine. Values are SI; the UI
 * formats to kW / kPa (bar) via `src/utils/format.ts`.
 */

/** Specific heat capacity of water, J/(kg·K) — 4.18 kJ/kgK. */
export const SPECIFIC_HEAT_WATER = 4180;

/** Density of water, kg/m³ (~20 °C). */
export const WATER_DENSITY = 1000;

/** Dynamic viscosity of water, Pa·s (~20 °C). */
export const WATER_VISCOSITY = 1.0e-3;

/**
 * Ventilation heat-loss factor, W·h/(m³·K): air ρ·cp ≈ 1.2 × 1006 / 3600 ≈ 0.33.
 * Used as `Q_vent = VENT_HEAT_FACTOR · ACH · V · ΔT` (V in m³, result in W).
 */
export const VENT_HEAT_FACTOR = 0.33;
