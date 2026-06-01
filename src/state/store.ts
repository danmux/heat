import { createContext } from '@lit/context';
import type { DesignConditions, Project } from '../types/project.ts';
import type { Rect, WallSide } from '../types/geometry.ts';
import type {
  CeilingSpec,
  Floor,
  Opening,
  Room,
  RoomType,
} from '../types/rooms.ts';
import type { Construction } from '../types/construction.ts';
import type { Point } from '../types/geometry.ts';
import type {
  EmitterType,
  EmitterZone,
  PlacedEmitter,
} from '../types/emitters.ts';
import type { SystemResult } from '../types/results.ts';
import { emptyProject } from '../data/empty-project.ts';
import { newFloor, newRoom } from '../data/factories.ts';
import { classifyProject } from '../geometry/classify.ts';
import { newId } from '../utils/id.ts';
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
    classifyProject(this.project);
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
    classifyProject(this.project);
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
    this.touchGeometry();
    return floor.id;
  }

  removeFloor(level: number): void {
    this.project.floors = this.project.floors.filter((f) => f.level !== level);
    this.touchGeometry();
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
    this.touchGeometry();
    return room.id;
  }

  /** Patch a room's scalar fields (name, type, rect, wall height, overrides). */
  updateRoom(roomId: string, patch: Partial<Room>): void {
    const room = this.findRoom(roomId);
    if (!room) return;
    Object.assign(room, patch);
    this.touchGeometry();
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
    this.touchGeometry();
  }

  // --- Wall / floor / ceiling constructions & openings ---

  setWallConstruction(
    roomId: string,
    side: WallSide,
    constructionId: string,
    thicknessMm?: number,
  ): void {
    const room = this.findRoom(roomId);
    if (!room) return;
    room.walls[side].constructionId = constructionId;
    room.walls[side].thicknessMm = thicknessMm;
    this.touch();
  }

  setFloorConstruction(roomId: string, constructionId: string): void {
    const room = this.findRoom(roomId);
    if (!room) return;
    room.floor.constructionId = constructionId;
    this.touch();
  }

  setCeiling(roomId: string, patch: Partial<CeilingSpec>): void {
    const room = this.findRoom(roomId);
    if (!room) return;
    Object.assign(room.ceiling, patch);
    // Marking a roof can change exposure → reclassify.
    this.touchGeometry();
  }

  /** Add an opening (window/door) to a wall; returns its id. */
  addOpening(roomId: string, fields: Omit<Opening, 'id'>): string | undefined {
    const room = this.findRoom(roomId);
    if (!room) return undefined;
    const opening: Opening = { id: newId(), ...fields };
    room.walls[opening.side].openings.push(opening);
    this.touch();
    return opening.id;
  }

  updateOpening(
    roomId: string,
    openingId: string,
    patch: Partial<Opening>,
  ): void {
    const room = this.findRoom(roomId);
    if (!room) return;
    for (const side of Object.keys(room.walls) as WallSide[]) {
      const opening = room.walls[side].openings.find((o) => o.id === openingId);
      if (opening) {
        Object.assign(opening, patch);
        this.touch();
        return;
      }
    }
  }

  removeOpening(roomId: string, openingId: string): void {
    const room = this.findRoom(roomId);
    if (!room) return;
    for (const side of Object.keys(room.walls) as WallSide[]) {
      room.walls[side].openings = room.walls[side].openings.filter(
        (o) => o.id !== openingId,
      );
    }
    this.touch();
  }

  // --- Emitters & zones ---

  /** Place an emitter of the given type in a room; returns its id. */
  addEmitter(
    floorLevel: number,
    roomId: string,
    typeId: string,
    at: Point,
  ): string | undefined {
    const floor = this.floorAt(floorLevel);
    if (!floor) return undefined;
    const emitter: PlacedEmitter = { id: newId(), typeId, roomId, at };
    floor.emitters.push(emitter);
    this.touch();
    return emitter.id;
  }

  updateEmitter(emitterId: string, patch: Partial<PlacedEmitter>): void {
    for (const floor of this.project.floors) {
      const emitter = floor.emitters.find((e) => e.id === emitterId);
      if (emitter) {
        Object.assign(emitter, patch);
        this.touch();
        return;
      }
    }
  }

  removeEmitter(emitterId: string): void {
    for (const floor of this.project.floors) {
      floor.emitters = floor.emitters.filter((e) => e.id !== emitterId);
    }
    this.touch();
  }

  /** Add a new-emitter zone (a marked region) to a room; returns its id. */
  addZone(floorLevel: number, roomId: string, rect: Rect): string | undefined {
    const floor = this.floorAt(floorLevel);
    if (!floor) return undefined;
    const zone: EmitterZone = { id: newId(), roomId, rect };
    floor.emitterZones.push(zone);
    this.touch();
    return zone.id;
  }

  removeZone(zoneId: string): void {
    for (const floor of this.project.floors) {
      floor.emitterZones = floor.emitterZones.filter((z) => z.id !== zoneId);
    }
    this.touch();
  }

  // --- Emitter type library ---

  addEmitterType(type: EmitterType): void {
    this.project.library.emitterTypes.push(type);
    this.touch();
  }

  updateEmitterType(id: string, patch: Partial<EmitterType>): void {
    const t = this.project.library.emitterTypes.find((x) => x.id === id);
    if (!t) return;
    Object.assign(t, patch);
    this.touch();
  }

  removeEmitterType(id: string): void {
    this.project.library.emitterTypes =
      this.project.library.emitterTypes.filter((t) => t.id !== id);
    this.touch();
  }

  // --- Construction library ---

  addConstruction(construction: Construction): void {
    this.project.library.constructions.push(construction);
    this.touch();
  }

  updateConstruction(id: string, patch: Partial<Construction>): void {
    const c = this.project.library.constructions.find((x) => x.id === id);
    if (!c) return;
    Object.assign(c, patch);
    this.touch();
  }

  removeConstruction(id: string): void {
    this.project.library.constructions =
      this.project.library.constructions.filter((c) => c.id !== id);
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

  /** Reclassify wall segments / exposure (after a geometry change), then touch. */
  private touchGeometry(): void {
    classifyProject(this.project);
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
