/**
 * Schema-version migrations. Older documents (from YAML or IndexedDB) are
 * upgraded to the current schema here so they remain loadable as the model
 * evolves. v1 is the baseline; add a case per future bump.
 */
import type { Project } from '../types/project.ts';
import { CURRENT_SCHEMA_VERSION } from '../types/project.ts';

/** Upgrade a raw, possibly-old document to the current schema. */
export function migrate(raw: unknown): Project {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Not a valid project document.');
  }
  const doc = raw as Partial<Project> & { schemaVersion?: number };
  let version = typeof doc.schemaVersion === 'number' ? doc.schemaVersion : 0;

  // Future upgrades go here, e.g.:
  // if (version < 2) { ...transform...; version = 2; }

  if (version > CURRENT_SCHEMA_VERSION) {
    throw new Error(
      `Project schema v${version} is newer than this app (v${CURRENT_SCHEMA_VERSION}).`,
    );
  }

  version = CURRENT_SCHEMA_VERSION;
  const project = { ...doc, schemaVersion: version } as Project;
  validate(project);
  return project;
}

/** Minimal structural validation of the required top-level shape. */
function validate(project: Project): void {
  if (!project.meta || typeof project.meta.id !== 'string') {
    throw new Error('Project is missing meta.id.');
  }
  if (!project.design || !Array.isArray(project.floors)) {
    throw new Error('Project is missing design conditions or floors.');
  }
  if (!project.library) {
    throw new Error('Project is missing its library.');
  }
}
