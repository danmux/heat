/**
 * Seeded standard emitter library. Outputs are quoted at the EN 442 reference
 * ΔT (50 K); `calc/emitter-sizing.ts` corrects them for low-ΔT operation.
 */
import type { EmitterType } from '../types/emitters.ts';

export const DEFAULT_EMITTER_TYPE_ID = 'std-emitter-radiator';

export const STANDARD_EMITTER_TYPES: EmitterType[] = [
  {
    id: DEFAULT_EMITTER_TYPE_ID,
    name: 'Standard steel panel radiator',
    kind: 'radiator',
    ratedOutputW: 1500,
    ratedDeltaT: 50,
    isStandard: true,
  },
  {
    id: 'std-emitter-aluminium',
    name: 'High-output aluminium radiator',
    kind: 'aluminium',
    ratedOutputW: 2500,
    ratedDeltaT: 50,
    isStandard: true,
  },
  {
    id: 'std-emitter-ufh',
    name: 'Underfloor heating circuit',
    kind: 'underfloor',
    ratedOutputW: 1200,
    ratedDeltaT: 50,
    isStandard: true,
  },
];
