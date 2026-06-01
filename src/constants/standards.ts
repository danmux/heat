/**
 * Design defaults and standards-derived constants (BS EN 12831-1, CIBSE,
 * BR 443). All are sensible defaults the user can override.
 */

/** Default indoor design temperature, °C. */
export const DEFAULT_INDOOR_C = 21;

/** Default outdoor design temperature, °C (UK). */
export const DEFAULT_OUTDOOR_C = -3;

/** Default flow / return temperatures, °C (low-temperature system). */
export const DEFAULT_FLOW_C = 45;
export const DEFAULT_RETURN_C = 40;

/** Default air permeability, m³/(h·m²) @ 50 Pa. */
export const DEFAULT_AIR_PERMEABILITY = 3.0;

/** Rule-of-thumb divisor: ACH ≈ air-permeability / 20. */
export const PERMEABILITY_TO_ACH_DIVISOR = 20;

/** Habitable-room minimum air-change rate (ACH). */
export const ACH_MIN = 0.5;

/** Design air-change cap without MVHR (ACH). */
export const ACH_MAX = 1.0;

/** Radiator output exponent (EN 442 steel/aluminium). */
export const RADIATOR_EXPONENT = 1.3;

/** EN 442 reference ΔT, K. */
export const EN442_REF_DELTA_T = 50;

/** Geometry tolerance, mm — never compare coordinates with `===`. */
export const EPSILON_MM = 1;

/** Area tolerance, m² — below this an exposed area is treated as zero. */
export const EPSILON_AREA_M2 = 1e-4;

/** Default floor-to-floor height, mm. */
export const DEFAULT_FLOOR_TO_FLOOR_MM = 2700;

/** Default wall height, mm. */
export const DEFAULT_WALL_HEIGHT_MM = 2400;
