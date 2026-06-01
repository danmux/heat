/**
 * Pipe hydraulics: internal diameter, velocity, Reynolds number, friction
 * factor (laminar 64/Re or Swamee-Jain turbulent), and Darcy-Weisbach pressure
 * drop. A worst-path traversal sums section drops from the heat source to the
 * hydraulically furthest emitter.
 */
import type {
  PipeMaterial,
  PipeNetwork,
  PipeSection,
} from '../types/pipework.ts';
import type { PipeResult } from '../types/results.ts';
import { WATER_DENSITY, WATER_VISCOSITY } from '../constants/physics.ts';
import { mmToM, paToKpa } from '../constants/units.ts';
import { PIPE_MATERIALS } from '../data/pipe-materials.ts';

/** Internal diameter (mm) for a material/OD, with a wall-thickness fallback. */
export function internalDiameterMm(
  material: PipeMaterial,
  odMm: number,
): number {
  const data = PIPE_MATERIALS[material];
  const tabulated = data.odToId[odMm];
  if (tabulated !== undefined) return tabulated;
  return Math.max(0, odMm - 2 * data.fallbackWallMm);
}

/** Flow velocity (m/s) for a mass flow through a given internal diameter. */
export function velocityMS(massFlowKgS: number, idMm: number): number {
  if (idMm <= 0) return 0;
  const volFlow = massFlowKgS / WATER_DENSITY; // m³/s
  const idM = mmToM(idMm);
  return (4 * volFlow) / (Math.PI * idM * idM);
}

/** Reynolds number for a velocity and internal diameter. */
export function reynolds(velocity: number, idMm: number): number {
  return (WATER_DENSITY * velocity * mmToM(idMm)) / WATER_VISCOSITY;
}

/**
 * Darcy friction factor: laminar `64/Re` below Re 2300, otherwise the
 * Swamee-Jain explicit approximation of Colebrook-White.
 */
export function frictionFactor(
  re: number,
  roughnessM: number,
  idM: number,
): number {
  if (re <= 0) return 0;
  if (re < 2300) return 64 / re;
  const term = roughnessM / (3.7 * idM) + 5.74 / re ** 0.9;
  const log = Math.log10(term);
  return 0.25 / (log * log);
}

/** Compute the hydraulic result for one section given its mass flow & length. */
export function computeSection(
  section: PipeSection,
  massFlowKgS: number,
  lengthM: number,
): PipeResult {
  const idMm = internalDiameterMm(section.material, section.externalDiameterMm);
  const idM = mmToM(idMm);
  const v = velocityMS(massFlowKgS, idMm);
  const re = reynolds(v, idMm);
  const f = frictionFactor(
    re,
    PIPE_MATERIALS[section.material].roughnessM,
    idM,
  );

  // Flow-and-return runs both pipes along the path → double the effective length.
  const runMultiplier = section.function === 'flow-and-return' ? 2 : 1;
  const lengthEffM =
    lengthM * runMultiplier * (1 + section.fittingsAllowancePct / 100);

  const dropPa =
    idM > 0 ? f * (lengthEffM / idM) * ((WATER_DENSITY * v * v) / 2) : 0;

  return {
    sectionId: section.id,
    idMm,
    lengthM,
    velocityMS: v,
    reynolds: re,
    frictionFactor: f,
    pressureDropKpa: paToKpa(dropPa),
  };
}

/**
 * Worst-path pressure drop (kPa): the largest cumulative section-drop sum from
 * the heat-source node to any emitter node, treating the network as an
 * undirected weighted graph (Dijkstra on max... actually shortest-path tree,
 * then the max over emitter nodes). Returns 0 without a heat source.
 */
export function worstPathDropKpa(
  network: PipeNetwork,
  drops: Map<string, number>,
): number {
  const source = network.heatSource;
  if (!source) return 0;

  const adjacency = new Map<string, { to: string; weight: number }[]>();
  const addEdge = (a: string, b: string, w: number): void => {
    if (!adjacency.has(a)) adjacency.set(a, []);
    adjacency.get(a)!.push({ to: b, weight: w });
  };
  for (const s of network.sections) {
    const w = drops.get(s.id) ?? 0;
    addEdge(s.fromNodeId, s.toNodeId, w);
    addEdge(s.toNodeId, s.fromNodeId, w);
  }

  // Dijkstra from the source node over non-negative section drops.
  const dist = new Map<string, number>();
  dist.set(source.pipeNodeId, 0);
  const visited = new Set<string>();
  const queue: string[] = [source.pipeNodeId];
  while (queue.length > 0) {
    // Pop the unvisited node with the smallest tentative distance.
    let bestIdx = 0;
    for (let i = 1; i < queue.length; i++) {
      if (
        (dist.get(queue[i]) ?? Infinity) <
        (dist.get(queue[bestIdx]) ?? Infinity)
      ) {
        bestIdx = i;
      }
    }
    const node = queue.splice(bestIdx, 1)[0];
    if (visited.has(node)) continue;
    visited.add(node);
    const base = dist.get(node) ?? Infinity;
    for (const edge of adjacency.get(node) ?? []) {
      const next = base + edge.weight;
      if (next < (dist.get(edge.to) ?? Infinity)) {
        dist.set(edge.to, next);
        queue.push(edge.to);
      }
    }
  }

  let worst = 0;
  for (const node of network.nodes) {
    if (node.kind !== 'emitter') continue;
    const d = dist.get(node.id);
    if (d !== undefined && d > worst) worst = d;
  }
  return worst;
}
