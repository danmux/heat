/** Small presentation helpers shared across components. */
import { kpaToBar, kgsToLpm, mm2ToM2 } from '../constants/units.ts';

/** Format a power value in watts, switching to kW above 1000 W. */
export function formatPower(watts: number): string {
  if (Math.abs(watts) >= 1000) {
    return `${(watts / 1000).toFixed(2)} kW`;
  }
  return `${Math.round(watts)} W`;
}

/** Format a heat loss in kW (the spec's primary unit). */
export function formatKw(watts: number): string {
  return `${(watts / 1000).toFixed(2)} kW`;
}

/** Format a temperature in °C. */
export function formatTemp(celsius: number): string {
  return `${celsius.toFixed(1)} °C`;
}

/** Format a mass flow (kg/s) as L/min, the field-friendly unit. */
export function formatFlow(kgPerS: number): string {
  return `${kgsToLpm(kgPerS).toFixed(1)} L/min`;
}

/** Format a pressure in kPa, with bar in brackets (per the spec). */
export function formatPressure(kPa: number): string {
  return `${kPa.toFixed(1)} kPa (${kpaToBar(kPa).toFixed(3)} bar)`;
}

/** Format an area given in mm² as m². */
export function formatArea(mm2: number): string {
  return `${mm2ToM2(mm2).toFixed(2)} m²`;
}

/** Format an area already in m². */
export function formatAreaM2(m2: number): string {
  return `${m2.toFixed(2)} m²`;
}
