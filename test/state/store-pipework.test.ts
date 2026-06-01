import { expect, test, vi } from 'vitest';
import { HeatingStore } from '../../src/state/store.ts';
import { DEFAULT_EMITTER_TYPE_ID } from '../../src/data/standard-emitters.ts';

function freshStore(): HeatingStore {
  return new HeatingStore({ save: vi.fn().mockResolvedValue(undefined) });
}

test('a heat source → emitter run produces a positive worst-path drop', () => {
  const store = freshStore();
  const room = store.project.floors[0].rooms[0];
  const emitterId = store.addEmitter(0, room.id, DEFAULT_EMITTER_TYPE_ID, {
    xMm: 2000,
    yMm: 1500,
  })!;

  store.setHeatSource(0, { xMm: 0, yMm: 0 });
  const sourceNode = store.project.pipework.heatSource!.pipeNodeId;
  const emitterNode = store.ensureEmitterNode(emitterId)!;
  store.addPipeSection(sourceNode, emitterNode, {
    material: 'copper',
    externalDiameterMm: 22,
    function: 'flow-and-return',
  });

  const result = store.results();
  expect(result.pipes).toHaveLength(1);
  expect(result.pipes[0].pressureDropKpa).toBeGreaterThan(0);
  expect(result.worstPathDropKpa).toBeGreaterThan(0);
});

test('insertTee splits a section into two and adds a tee node', () => {
  const store = freshStore();
  const a = store.addPipeNode(0, { xMm: 0, yMm: 0 });
  const b = store.addPipeNode(0, { xMm: 4000, yMm: 0 });
  const sectionId = store.addPipeSection(a, b);
  const teeId = store.insertTee(sectionId, { xMm: 2000, yMm: 0 })!;

  expect(store.project.pipework.sections).toHaveLength(2);
  const tee = store.project.pipework.nodes.find((n) => n.id === teeId)!;
  expect(tee.kind).toBe('tee');
});

test('removePipeSection prunes the now-orphan endpoint nodes', () => {
  const store = freshStore();
  const a = store.addPipeNode(0, { xMm: 0, yMm: 0 });
  const b = store.addPipeNode(0, { xMm: 1000, yMm: 0 });
  const sectionId = store.addPipeSection(a, b);
  store.removePipeSection(sectionId);
  expect(store.project.pipework.sections).toHaveLength(0);
  expect(store.project.pipework.nodes).toHaveLength(0);
});

test('flow-and-return drops more pressure than flow-only (doubled run)', () => {
  const store = freshStore();
  const a = store.addPipeNode(0, { xMm: 0, yMm: 0 });
  const b = store.addPipeNode(0, { xMm: 5000, yMm: 0 });
  // Give the system a flow by ensuring there is some loss-driven primary flow.
  const id = store.addPipeSection(a, b, { function: 'flow-and-return' });
  const far = store.results().pipes.find((p) => p.sectionId === id)!;

  store.updatePipeSection(id, { function: 'flow-only' });
  const single = store.results().pipes.find((p) => p.sectionId === id)!;

  expect(far.pressureDropKpa).toBeGreaterThan(single.pressureDropKpa);
});

test('YAML round-trips a project with pipework', () => {
  const store = freshStore();
  const a = store.addPipeNode(0, { xMm: 0, yMm: 0 });
  const b = store.addPipeNode(0, { xMm: 1000, yMm: 0 });
  store.addPipeSection(a, b);
  store.setHeatSource(0, { xMm: 0, yMm: 0 });
  // (round-trip itself is covered in io/yaml.test.ts; here we just assert the
  // graph is structurally present and JSON-cloneable.)
  const clone = structuredClone(store.project);
  expect(clone.pipework.sections.length).toBe(1);
  expect(clone.pipework.heatSource).toBeTruthy();
});
