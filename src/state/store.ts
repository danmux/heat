import { createContext } from '@lit/context';
import type { DesignConditions, Project } from '../types/project.ts';
import type { Rect } from '../types/geometry.ts';
import type { Floor, Room, RoomType } from '../types/rooms.ts';
import type { SystemResult } from '../types/results.ts';
import { emptyProject } from '../data/empty-project.ts';
import { newFloor, newRoom } from '../data/factories.ts';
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

  // --- Floors ---

  /** Add a new floor one level above the current top floor; returns its id. */
  addFloor(): string {
    const topLevel = this.project.floors.reduce(
      (max, f) => Math.max(max, f.level),
      -1,
    );
    const floor = newFloor(topLevel + 1);
    this.project.floors.push(floor);
    this.touch();
    return floor.id;
  }

  removeFloor(level: number): void {
    this.project.floors = this.project.floors.filter((f) => f.level !== level);
    this.touch();
  }

  // --- Rooms ---

  /** Add a room (in plan coordinates, mm) to the given floor; returns its id. */
  addRoom(
    floorLevel: number,
    rect: Rect,
    opts: { name?: string; type?: RoomType } = {},
  ): string | undefined {
    const floor = this.floorAt(floorLevel);
    if (!floor) return undefined;
    const room = newRoom(rect, opts);
    floor.rooms.push(room);
    this.touch();
    return room.id;
  }

  /** Patch a room's scalar fields (name, type, rect, wall height, overrides). */
  updateRoom(roomId: string, patch: Partial<Room>): void {
    const room = this.findRoom(roomId);
    if (!room) return;
    Object.assign(room, patch);
    this.touch();
  }

  removeRoom(roomId: string): void {
    for (const floor of this.project.floors) {
      const before = floor.rooms.length;
      floor.rooms = floor.rooms.filter((r) => r.id !== roomId);
      if (floor.rooms.length !== before) {
        floor.emitters = floor.emitters.filter((e) => e.roomId !== roomId);
        floor.emitterZones = floor.emitterZones.filter(
          (z) => z.roomId !== roomId,
        );
      }
    }
    this.touch();
  }

  private floorAt(level: number): Floor | undefined {
    return this.project.floors.find((f) => f.level === level);
  }

  private findRoom(roomId: string): Room | undefined {
    for (const floor of this.project.floors) {
      const room = floor.rooms.find((r) => r.id === roomId);
      if (room) return room;
    }
    return undefined;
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
