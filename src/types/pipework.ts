/**
 * Pipework as a node/section graph spanning floors via risers. Hydraulics
 * (velocity, Reynolds, friction, pressure drop) live in
 * `src/calc/pipe-hydraulics.ts`.
 */
import type { Point } from './geometry.ts';

export type PipeMaterial = 'copper' | 'pex' | 'pe-rt' | 'steel';
export type PipeFunction = 'flow-and-return' | 'flow-only';

export type PipeNodeKind =
  | 'endpoint'
  | 'tee'
  | 'riser'
  | 'heat-source'
  | 'emitter';

export interface PipeNode {
  id: string;
  floorLevel: number;
  at: Point;
  kind: PipeNodeKind;
  /** Emitter id or heat-source id, for attach nodes. */
  refId?: string;
}

export interface PipeSection {
  id: string;
  fromNodeId: string;
  toNodeId: string;
  floorLevel: number;
  material: PipeMaterial;
  /** External diameter (mm); internal diameter via `data/pipe-materials.ts`. */
  externalDiameterMm: number;
  /** Percentage uplift on straight-pipe loss for fittings. */
  fittingsAllowancePct: number;
  function: PipeFunction;
  /** Vertical run between floors. */
  isRiser?: boolean;
  /** Floor-to-floor height (mm) when a riser. */
  riserSpanMm?: number;
}

export interface HeatSource {
  id: string;
  kind: 'heat-pump' | 'boiler';
  floorLevel: number;
  at: Point;
  pipeNodeId: string;
}

export interface PipeNetwork {
  nodes: PipeNode[];
  sections: PipeSection[];
  heatSource?: HeatSource;
}
