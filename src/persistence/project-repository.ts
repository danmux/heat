/**
 * The only module that touches the Dexie `db`. Loads/saves whole project
 * documents and lists their metadata for the multi-project dialog.
 */
import type { Project, ProjectMeta } from '../types/project.ts';
import { emptyProject } from '../data/empty-project.ts';
import { db } from './db.ts';

/** Project metadata, most-recently-modified first. */
export async function listProjects(): Promise<ProjectMeta[]> {
  const projects = await db.projects
    .orderBy('meta.modified')
    .reverse()
    .toArray();
  return projects.map((p) => p.meta);
}

export async function loadProject(id: string): Promise<Project | undefined> {
  return db.projects.get(id);
}

export async function saveProject(project: Project): Promise<void> {
  // Store a structural clone so later in-memory mutations can't leak in.
  await db.projects.put(structuredClone(project));
}

export async function deleteProject(id: string): Promise<void> {
  await db.projects.delete(id);
}

/** Build (but do not yet persist) a fresh project. */
export function createProject(name: string): Project {
  return emptyProject(name);
}
