/** Small presentation helpers shared across components. */

/** Format a power value in watts, switching to kW above 1000 W. */
export function formatPower(watts: number): string {
  if (Math.abs(watts) >= 1000) {
    return `${(watts / 1000).toFixed(2)} kW`;
  }
  return `${Math.round(watts)} W`;
}

/** Format a temperature in °C. */
export function formatTemp(celsius: number): string {
  return `${celsius.toFixed(1)} °C`;
}
