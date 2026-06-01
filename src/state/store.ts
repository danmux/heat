import { createContext } from '@lit/context';
import type { Project } from '../types/project.ts';
import { emptyProject } from '../data/empty-project.ts';

/**
 * Application state container.
 *
 * Provided via `@lit/context` so any descendant component can `@consume` the
 * current {@link Project} without prop-drilling. The root `<heat-app>` owns the
 * single source of truth and provides it.
 *
 * Phase 0 keeps this minimal — it holds one project and a revision counter.
 * Later phases grow it with mutation methods, results-cache invalidation, and
 * autosave wiring (see doc 06).
 */
export class HeatingStore {
  /** The single project document (the persisted source of truth). */
  project: Project = emptyProject();

  /** Bumped on every mutation; keys the memoized results cache. */
  revision = 0;

  /** Bump the revision and stamp the project as modified. */
  protected touch(): void {
    this.revision++;
    this.project.meta.modified = new Date().toISOString();
  }
}

/** Context token used by providers and consumers of the store. */
export const heatingStoreContext = createContext<HeatingStore>(
  Symbol('heating-store'),
);
