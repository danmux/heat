/**
 * Factory for an empty project: sane design defaults, the standard libraries
 * loaded, and one ground floor with a single starter room. Replaces the old
 * `emptySystem`. Pure data — round-trips structurally.
 */
import type { Project } from '../types/project.ts';
import { CURRENT_SCHEMA_VERSION } from '../types/project.ts';
import { newId } from '../utils/id.ts';
import {
  DEFAULT_AIR_PERMEABILITY,
  DEFAULT_FLOW_C,
  DEFAULT_INDOOR_C,
  DEFAULT_OUTDOOR_C,
  DEFAULT_RETURN_C,
} from '../constants/standards.ts';
import { STANDARD_CONSTRUCTIONS } from './standard-constructions.ts';
import { STANDARD_EMITTER_TYPES } from './standard-emitters.ts';
import { newFloor, newRoom } from './factories.ts';

/** Build a fresh project document with the given display name. */
export function emptyProject(name = 'New project'): Project {
  const now = new Date().toISOString();
  const ground = newFloor(0);
  ground.rooms.push(
    newRoom(
      { xMm: 0, yMm: 0, wMm: 4000, hMm: 3000 },
      { name: 'Living room', type: 'living' },
    ),
  );

  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    meta: { id: newId(), name, created: now, modified: now },
    design: {
      indoorDefaultC: DEFAULT_INDOOR_C,
      outdoorC: DEFAULT_OUTDOOR_C,
      flowTempC: DEFAULT_FLOW_C,
      returnTempC: DEFAULT_RETURN_C,
      airPermeabilityM3hm2: DEFAULT_AIR_PERMEABILITY,
    },
    library: {
      // Clone so user edits never mutate the shared seed arrays.
      constructions: structuredClone(STANDARD_CONSTRUCTIONS),
      emitterTypes: structuredClone(STANDARD_EMITTER_TYPES),
    },
    floors: [ground],
    pipework: { nodes: [], sections: [] },
  };
}
