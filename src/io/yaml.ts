/**
 * Project ↔ YAML. The model is pure data, so serialization is structural and
 * lossless. Import runs through `migrations.migrate` to validate / upgrade.
 */
import yaml from 'js-yaml';
import type { Project } from '../types/project.ts';
import { migrate } from './migrations.ts';

export function projectToYaml(project: Project): string {
  return yaml.dump(project, { noRefs: true, sortKeys: false });
}

export function yamlToProject(text: string): Project {
  return migrate(yaml.load(text));
}

/** Trigger a browser download of the project as a `.yaml` file. */
export function downloadYaml(project: Project): void {
  const blob = new Blob([projectToYaml(project)], {
    type: 'application/x-yaml',
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `${safeFileName(project.meta.name)}.yaml`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

/** Read and parse a YAML file selected via `<input type="file">`. */
export async function readYamlFile(file: File): Promise<Project> {
  return yamlToProject(await file.text());
}

function safeFileName(name: string): string {
  const cleaned = name
    .trim()
    .replace(/[^\w.-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'project';
}
