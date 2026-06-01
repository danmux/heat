import { expect, test } from 'vitest';
import { migrate } from '../../src/io/migrations.ts';
import { CURRENT_SCHEMA_VERSION } from '../../src/types/project.ts';
import { emptyProject } from '../../src/data/empty-project.ts';

test('a document missing schemaVersion is upgraded to current', () => {
  const project = emptyProject();
  const raw = { ...project } as Record<string, unknown>;
  delete raw.schemaVersion;
  const migrated = migrate(raw);
  expect(migrated.schemaVersion).toBe(CURRENT_SCHEMA_VERSION);
});

test('a newer schema version is rejected', () => {
  const project = emptyProject();
  expect(() =>
    migrate({ ...project, schemaVersion: CURRENT_SCHEMA_VERSION + 1 }),
  ).toThrow(/newer/);
});

test('structurally invalid documents are rejected', () => {
  expect(() => migrate(null)).toThrow();
  expect(() => migrate({ schemaVersion: 1 })).toThrow(/meta/);
});
