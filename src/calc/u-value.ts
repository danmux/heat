/**
 * U-value from a layered construction: `U = 1 / (Rsi + Σ(t_i/λ_i) + Rso)`.
 * `fixedUValue` short-circuits the build-up (rated windows/doors). For `solid`
 * constructions the single layer's thickness is overridden by the per-wall
 * value when supplied.
 */
import type { Construction } from '../types/construction.ts';
import { mmToM } from '../constants/units.ts';

/** Compute the U-value (W/m²K) of a construction. */
export function uValue(
  construction: Construction,
  thicknessOverrideMm?: number,
): number {
  if (construction.fixedUValue !== undefined) return construction.fixedUValue;

  const { insideM2KW, outsideM2KW } = construction.surface;
  let layerResistance = 0;
  for (const [i, layer] of construction.layers.entries()) {
    const thicknessMm =
      construction.buildUp === 'solid' &&
      i === 0 &&
      thicknessOverrideMm !== undefined
        ? thicknessOverrideMm
        : layer.thicknessMm;
    if (layer.conductivityWmK > 0) {
      layerResistance += mmToM(thicknessMm) / layer.conductivityWmK;
    }
  }

  const totalResistance = insideM2KW + layerResistance + outsideM2KW;
  return totalResistance > 0 ? 1 / totalResistance : 0;
}

/** Index a construction library by id for O(1) lookup. */
export function indexConstructions(
  constructions: Construction[],
): Map<string, Construction> {
  return new Map(constructions.map((c) => [c.id, c]));
}
