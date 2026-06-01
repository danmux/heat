/**
 * IndexedDB access via Dexie. Each row is one full {@link Project} document
 * (single-document model), keyed by `meta.id` and indexed by `meta.modified`
 * for the "recent projects" list.
 */
import Dexie, { type Table } from 'dexie';
import type { Project } from '../types/project.ts';

class HeatDb extends Dexie {
  projects!: Table<Project, string>;

  constructor() {
    super('heat');
    this.version(1).stores({ projects: '&meta.id, meta.modified' });
  }
}

export const db = new HeatDb();
