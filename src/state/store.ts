import { createContext } from '@lit/context';
import type { DesignConditions, Project } from '../types/project.ts';
import type { SystemResult } from '../types/results.ts';
import { emptyProject } from '../data/empty-project.ts';
import { ResultsCache } from './results-cache.ts';
import { Autosave } from '../persistence/autosave.ts';
import {
  listProjects,
  loadProject,
  saveProject,
} from '../persistence/project-repository.ts';

/**
 * Application state container: the single source of truth for the current
 * {@link Project}. Provided via `@lit/context` so descendants can `@consume` it.
 *
 * It is an `EventTarget`; every mutation bumps `revision`, invalidates the
 * results cache, schedules an autosave, stamps `meta.modified`, and dispatches
 * a `change` event. Components subscribe via {@link StoreController}.
 */
export class HeatingStore extends EventTarget {
  project: Project;
  revision = 0;
  readonly autosave: Autosave;

  private readonly cache = new ResultsCache();

  constructor(options: { save?: (p: Project) => Promise<void> } = {}) {
    super();
    this.project = emptyProject();
    this.autosave = new Autosave(options.save ?? saveProject);
  }

  /** Memoized derived results for the current project. */
  results(): SystemResult {
    return this.cache.compute(this.project, this.revision);
  }

  // --- Lifecycle ---------------------------------------------------------

  /** Load the most-recently-modified stored project, or seed a fresh one. */
  async init(): Promise<void> {
    try {
      const metas = await listProjects();
      if (metas.length > 0) {
        const loaded = await loadProject(metas[0].id);
        if (loaded) {
          this.adopt(loaded);
          return;
        }
      }
      // Nothing stored yet — persist the seeded project so it survives reload.
      await this.autosave.flush();
      this.autosave.schedule(this.project);
    } catch {
      // No IndexedDB (e.g. in tests) — keep the in-memory seeded project.
    }
  }

  /** Switch to an existing stored project, flushing any pending save first. */
  async openProject(id: string): Promise<void> {
    await this.autosave.flush();
    const loaded = await loadProject(id);
    if (loaded) this.adopt(loaded);
  }

  /** Replace the current project with a fresh one and persist it. */
  async newProject(name: string): Promise<void> {
    await this.autosave.flush();
    this.adopt(emptyProject(name));
    this.autosave.schedule(this.project);
  }

  /** Adopt an imported project (e.g. from YAML) and persist it. */
  async importProject(project: Project): Promise<void> {
    await this.autosave.flush();
    this.adopt(project);
    this.autosave.schedule(this.project);
  }

  /** Adopt a project document as the current one (no autosave on its own). */
  private adopt(project: Project): void {
    this.project = project;
    this.revision++;
    this.cache.invalidate();
    this.dispatchEvent(new Event('change'));
  }

  // --- Mutations ---------------------------------------------------------

  setDesignConditions(patch: Partial<DesignConditions>): void {
    Object.assign(this.project.design, patch);
    this.touch();
  }

  renameProject(name: string): void {
    this.project.meta.name = name;
    this.touch();
  }

  /**
   * Apply an arbitrary mutation to the project, then bump/persist/notify.
   * Used by feature-specific mutation methods added in later phases.
   */
  mutate(fn: (project: Project) => void): void {
    fn(this.project);
    this.touch();
  }

  /** Bump revision, invalidate cache, stamp modified, autosave, and notify. */
  private touch(): void {
    this.revision++;
    this.cache.invalidate();
    this.project.meta.modified = new Date().toISOString();
    this.autosave.schedule(this.project);
    this.dispatchEvent(new Event('change'));
  }
}

/** Context token used by providers and consumers of the store. */
export const heatingStoreContext = createContext<HeatingStore>(
  Symbol('heating-store'),
);
