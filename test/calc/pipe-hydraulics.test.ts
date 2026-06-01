import { expect, test } from 'vitest';
import type { PipeNetwork, PipeSection } from '../../src/types/pipework.ts';
import {
  computeSection,
  frictionFactor,
  internalDiameterMm,
  reynolds,
  velocityMS,
  worstPathDropKpa,
} from '../../src/calc/pipe-hydraulics.ts';

test('internalDiameterMm looks up tabulated sizes with a fallback', () => {
  expect(internalDiameterMm('copper', 22)).toBe(20.2);
  // Untabulated OD falls back to OD − 2·wall.
  expect(internalDiameterMm('copper', 100)).toBeCloseTo(100 - 2 * 0.9, 6);
});

test('velocity and Reynolds follow the continuity / Re definitions', () => {
  const v = velocityMS(0.1, 20.2); // kg/s through 20.2 mm ID
  // volFlow 1e-4 m³/s ÷ area(π·0.0202²/4) ≈ 0.312 m/s.
  expect(v).toBeCloseTo(0.312, 2);
  expect(reynolds(v, 20.2)).toBeCloseTo((1000 * v * 0.0202) / 1e-3, 4);
});

test('friction factor: laminar 64/Re below 2300, turbulent above', () => {
  expect(frictionFactor(1000, 1.5e-6, 0.02)).toBeCloseTo(64 / 1000, 8);
  const turbulent = frictionFactor(10000, 1.5e-6, 0.02);
  expect(turbulent).toBeGreaterThan(0.02);
  expect(turbulent).toBeLessThan(0.05);
});

test('computeSection returns a positive drop in kPa', () => {
  const section: PipeSection = {
    id: 's1',
    fromNodeId: 'a',
    toNodeId: 'b',
    floorLevel: 0,
    material: 'copper',
    externalDiameterMm: 22,
    fittingsAllowancePct: 0,
    function: 'flow-only',
  };
  const res = computeSection(section, 0.1, 10);
  expect(res.idMm).toBe(20.2);
  expect(res.lengthM).toBe(10);
  expect(res.pressureDropKpa).toBeGreaterThan(0);
});

test('worstPathDropKpa is the max source→emitter cumulative drop', () => {
  const network: PipeNetwork = {
    nodes: [
      { id: 'n0', floorLevel: 0, at: { xMm: 0, yMm: 0 }, kind: 'heat-source' },
      { id: 'n1', floorLevel: 0, at: { xMm: 0, yMm: 0 }, kind: 'tee' },
      { id: 'n2', floorLevel: 0, at: { xMm: 0, yMm: 0 }, kind: 'emitter' },
      { id: 'n3', floorLevel: 0, at: { xMm: 0, yMm: 0 }, kind: 'emitter' },
    ],
    sections: [
      sec('s1', 'n0', 'n1'),
      sec('s2', 'n1', 'n2'),
      sec('s3', 'n1', 'n3'),
    ],
    heatSource: {
      id: 'hs',
      kind: 'heat-pump',
      floorLevel: 0,
      at: { xMm: 0, yMm: 0 },
      pipeNodeId: 'n0',
    },
  };
  const drops = new Map([
    ['s1', 10],
    ['s2', 5],
    ['s3', 20],
  ]);
  // n2: 10+5 = 15; n3: 10+20 = 30 → worst 30.
  expect(worstPathDropKpa(network, drops)).toBe(30);
});

function sec(id: string, fromNodeId: string, toNodeId: string): PipeSection {
  return {
    id,
    fromNodeId,
    toNodeId,
    floorLevel: 0,
    material: 'copper',
    externalDiameterMm: 22,
    fittingsAllowancePct: 0,
    function: 'flow-only',
  };
}
