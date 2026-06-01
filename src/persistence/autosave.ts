/**
 * Debounced autosave controller. The store calls `schedule(project)` on every
 * mutation; saves are keyed by `meta.id` so a just-switched project is never
 * clobbered. `flush()` forces a pending save before switching/closing.
 */
import type { Project } from '../types/project.ts';
import { debounce, type Debounced } from '../utils/debounce.ts';

export type SaveStatus = 'idle' | 'dirty' | 'saving' | 'saved';

export class Autosave {
  status: SaveStatus = 'idle';

  /** Notified whenever `status` changes (wired to the status bar). */
  onStatusChange?: (status: SaveStatus) => void;

  private pending?: Project;
  private readonly debounced: Debounced<[Project]>;

  constructor(
    private readonly save: (p: Project) => Promise<void>,
    debounceMs = 500,
  ) {
    this.debounced = debounce((project: Project) => {
      void this.commit(project);
    }, debounceMs);
  }

  /** Mark dirty and schedule a debounced save of the given project. */
  schedule(project: Project): void {
    this.pending = project;
    this.setStatus('dirty');
    this.debounced(project);
  }

  /** Immediately persist any pending save (call before switching projects). */
  async flush(): Promise<void> {
    this.debounced.cancel();
    if (this.pending) await this.commit(this.pending);
  }

  private async commit(project: Project): Promise<void> {
    this.setStatus('saving');
    try {
      await this.save(project);
      this.pending = undefined;
      this.setStatus('saved');
    } catch {
      // Leave it dirty so the next mutation retries.
      this.setStatus('dirty');
    }
  }

  private setStatus(status: SaveStatus): void {
    this.status = status;
    this.onStatusChange?.(status);
  }
}
