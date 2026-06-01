# 06 — Persistence & YAML I/O

All storage is in the browser. A project is a single structured document; the same
document round-trips to IndexedDB (autosave + multi-project) and to YAML (explicit
import/export).

## IndexedDB via Dexie (`src/persistence/`)

**Why Dexie:** higher-level table/query API over IndexedDB that maps cleanly onto a
projects collection, with transactions and indices; ~30–40 KB. (Alternative: the tiny
`idb` wrapper, or a single JSON blob — but Dexie's listing/indexing pays off for
multi-project support.)

`db.ts`

```ts
import Dexie, { type Table } from 'dexie';
import type { Project } from '../types/project.ts';

class HeatDb extends Dexie {
  projects!: Table<Project, string>; // keyed by meta.id
  constructor() {
    super('heat');
    // index meta.modified for the "recent projects" list
    this.version(1).stores({ projects: '&meta.id, meta.modified' });
  }
}
export const db = new HeatDb();
```

`project-repository.ts` — the only module that touches `db`:

```ts
export async function listProjects(): Promise<ProjectMeta[]>;
export async function loadProject(id: string): Promise<Project | undefined>;
export async function saveProject(project: Project): Promise<void>;
export async function deleteProject(id: string): Promise<void>;
export function createProject(name: string): Project; // emptyProject + new id
```

Each row is one **full `Project` document** (single-document model) — no normalization
across tables, which keeps load/save trivial and matches the YAML shape exactly.

`autosave.ts` — a debounced controller the store calls on every mutation:

```ts
export class Autosave {
  constructor(
    private save: (p: Project) => Promise<void>,
    private debounceMs = 500,
  ) {}
  // status: 'idle' | 'dirty' | 'saving' | 'saved'  → shown in heat-statusbar
  schedule(project: Project): void; // debounced saveProject
  flush(): Promise<void>; // called before switching/closing a project
}
```

## Store integration (`src/state/store.ts`)

Grow the existing `HeatingStore` into the project store while **keeping the
`heatingStoreContext` export** so `heat-app.ts`'s `@provide` keeps working:

- Holds `project: Project` (replacing the old `system`) plus a `revision` counter.
- Mutation methods (`addRoom`, `moveRoom`, `addOpening`, `setDesignConditions`, …) all:
  bump `meta.modified` + `revision`, invalidate `results-cache`, and call
  `autosave.schedule(project)`.
- On construction, loads the last-opened project from Dexie, or seeds `emptyProject`
  with standard libraries from `data/`.
- Transient UI state (selection, active floor) lives in a sibling context
  (`state/selected.ts`), **not** in the persisted `Project`.

## YAML import/export (`src/io/`)

**Library:** `js-yaml` (~15–20 KB). Because the model is pure data (no class
instances, no methods), serialization is structural.

`yaml.ts`

```ts
import yaml from 'js-yaml';

export function projectToYaml(project: Project): string {
  return yaml.dump(project, { noRefs: true, sortKeys: false });
}

export function yamlToProject(text: string): Project {
  const raw = yaml.load(text);
  return migrate(raw as Project); // io/migrations.ts validates schemaVersion
}

export function downloadYaml(project: Project): void {
  // Blob + anchor download (works in all browsers); suggestedName = project.meta.name
}

export async function readYamlFile(file: File): Promise<Project> {
  return yamlToProject(await file.text());
}
```

- **Download**: a `Blob` + temporary anchor works everywhere. Where available
  (Chrome/Edge), `showSaveFilePicker` can be used for a nicer save dialog, with the
  Blob path as fallback.
- **Upload**: `<input type="file" accept=".yaml,.yml">` (or `showOpenFilePicker`).
- UI lives in `components/dialogs/heat-import-export.ts`.

`migrations.ts` upgrades older documents by `schemaVersion`, so YAML files and stored
projects remain loadable as the schema evolves. Importing a YAML file creates/replaces
a project in Dexie via the repository, then the store loads it.

## New dependencies

`dexie`, `js-yaml` (+ `@types/js-yaml`), and optionally `uplot` for the chart (doc 04).
All are client-side and tree-shakeable; total added bundle ≈ 90–110 KB if all three
are used.
