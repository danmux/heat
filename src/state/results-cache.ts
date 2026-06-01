/**
 * Memoized derived results, keyed on the store's revision counter. Keeps
 * `computeProject` (the pure, worker-ready boundary) from re-running on every
 * render — only on actual model changes.
 */
import type { Project } from '../types/project.ts';
import type { SystemResult } from '../types/results.ts';
import { computeProject } from '../calc/aggregate.ts';

export class ResultsCache {
  private revision = -1;
  private result?: SystemResult;

  /** Return cached results, recomputing only when the revision changed. */
  compute(project: Project, revision: number): SystemResult {
    if (revision !== this.revision || this.result === undefined) {
      this.result = computeProject(project);
      this.revision = revision;
    }
    return this.result;
  }

  /** Force the next `compute` to recalculate. */
  invalidate(): void {
    this.revision = -1;
  }
}
