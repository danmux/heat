/**
 * The top-level project document. The entire tree is plain data (no methods,
 * no class instances) so it round-trips structurally to YAML and IndexedDB.
 * A factory for an empty project lives in `src/data/empty-project.ts`.
 */
import type { Construction } from './construction.ts';
import type { EmitterType } from './emitters.ts';
import type { Floor } from './rooms.ts';
import type { PipeNetwork } from './pipework.ts';

/** Bumped whenever the persisted schema changes; see `src/io/migrations.ts`. */
export const CURRENT_SCHEMA_VERSION = 1;

export interface Project {
  schemaVersion: number;
  meta: ProjectMeta;
  design: DesignConditions;
  library: {
    /** Standard set seeded from `data/`, user-editable. */
    constructions: Construction[];
    emitterTypes: EmitterType[];
  };
  /** Ordered bottom→top; index aligns with `Floor.level`. */
  floors: Floor[];
  /** Single graph spanning floors via risers. */
  pipework: PipeNetwork;
}

export interface ProjectMeta {
  /** crypto.randomUUID. */
  id: string;
  name: string;
  /** ISO string. */
  created: string;
  /** ISO string. */
  modified: string;
}

export interface DesignConditions {
  indoorDefaultC: number;
  outdoorC: number;
  flowTempC: number;
  /** ΔT derived from flow − return. */
  returnTempC: number;
  /** m³/(h·m²) @ 50 Pa. */
  airPermeabilityM3hm2: number;
}
