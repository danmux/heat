/**
 * Constructions: layered fabric build-ups that yield a U-value.
 *
 * The library is seeded from `src/data/standard-constructions.ts` and is
 * user-extendable. `src/calc/u-value.ts` turns a construction into a U-value.
 */

export type ConstructionKind =
  | 'wall'
  | 'door'
  | 'window'
  | 'floor'
  | 'ceiling'
  | 'roof';

/**
 * 'solid'    → the user may enter a thickness per wall; the single
 *              variable-thickness layer is scaled to that thickness.
 * 'built-up' → a fixed layered build-up (e.g. brick cavity wall).
 */
export type BuildUpType = 'solid' | 'built-up';

/** One layer of a construction build-up. */
export interface Layer {
  name: string;
  /** Fixed for built-up; nominal (overridable) for a solid construction. */
  thicknessMm: number;
  /** Thermal conductivity λ; resistance contribution = thickness(m) / λ. */
  conductivityWmK: number;
}

/** Inside / outside surface (film) resistances. */
export interface SurfaceResistances {
  /** Rsi (m²·K/W). */
  insideM2KW: number;
  /** Rso (m²·K/W). */
  outsideM2KW: number;
}

export interface Construction {
  id: string;
  name: string;
  kind: ConstructionKind;
  buildUp: BuildUpType;
  layers: Layer[];
  surface: SurfaceResistances;
  /** Seeded standards are flagged; the user copies/extends them. */
  isStandard: boolean;
  /** Optional shortcut for rated window/door values; short-circuits the build-up. */
  fixedUValue?: number;
}
