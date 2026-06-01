import { expect, test } from 'vitest';
import { projectToYaml, yamlToProject } from '../../src/io/yaml.ts';
import { emptyProject } from '../../src/data/empty-project.ts';

test('project → yaml → project is lossless', () => {
  const project = emptyProject('Round trip');
  const restored = yamlToProject(projectToYaml(project));
  expect(restored).toEqual(project);
});

test('yaml output is human-readable, key order preserved', () => {
  const yaml = projectToYaml(emptyProject('Readable'));
  // schemaVersion is the first key (sortKeys: false keeps insertion order).
  expect(yaml.startsWith('schemaVersion:')).toBe(true);
  expect(yaml).toContain('name: Readable');
});
