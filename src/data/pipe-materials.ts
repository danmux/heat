/**
 * Pipe material data: absolute roughness ε (m) and an external→internal
 * diameter lookup per material. Where an OD isn't tabulated, a typical wall
 * thickness gives a fallback ID.
 */
import type { PipeMaterial } from '../types/pipework.ts';

export interface PipeMaterialData {
  /** Absolute roughness, m (Darcy-Weisbach / Swamee-Jain). */
  roughnessM: number;
  /** OD (mm) → ID (mm) for common sizes. */
  odToId: Record<number, number>;
  /** Typical wall thickness (mm), used when an OD isn't tabulated. */
  fallbackWallMm: number;
}

export const PIPE_MATERIALS: Record<PipeMaterial, PipeMaterialData> = {
  copper: {
    roughnessM: 1.5e-6,
    odToId: { 15: 13.6, 22: 20.2, 28: 26.2, 35: 32.6, 42: 39.6, 54: 51.6 },
    fallbackWallMm: 0.9,
  },
  pex: {
    roughnessM: 1.5e-6,
    odToId: { 16: 12.0, 20: 14.4, 25: 18.0, 32: 23.2 },
    fallbackWallMm: 2.0,
  },
  'pe-rt': {
    roughnessM: 1.5e-6,
    odToId: { 16: 12.0, 20: 14.4, 25: 18.0, 32: 23.2 },
    fallbackWallMm: 2.0,
  },
  steel: {
    roughnessM: 4.5e-5,
    odToId: {
      21.3: 16.1,
      26.9: 21.7,
      33.7: 27.3,
      42.4: 36.0,
      48.3: 41.9,
      60.3: 53.1,
    },
    fallbackWallMm: 2.6,
  },
};

/** Common external diameters offered per material in the UI. */
export const PIPE_OD_OPTIONS: Record<PipeMaterial, number[]> = {
  copper: [15, 22, 28, 35, 42, 54],
  pex: [16, 20, 25, 32],
  'pe-rt': [16, 20, 25, 32],
  steel: [21.3, 26.9, 33.7, 42.4, 48.3, 60.3],
};
