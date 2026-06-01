/**
 * Whole-project compute orchestration. Pure: a function of the `Project` only,
 * so it is memoizable (see `state/results-cache.ts`) and worker-ready behind a
 * single boundary. Wall segments and floor/ceiling exposure are classified
 * fresh from the current geometry here, so results always match the model
 * regardless of the editor's stored snapshots.
 */
import type { DesignConditions, Project } from '../types/project.ts';
import type { Room } from '../types/rooms.ts';
import type { PipeNode } from '../types/pipework.ts';
import type { PipeResult, RoomResult, SystemResult } from '../types/results.ts';
import { mmToM } from '../constants/units.ts';
import { classifyRoomWalls } from '../geometry/adjacency.ts';
import {
  ceilingExposure,
  floorAbove,
  floorBelow,
  floorExposure,
} from '../geometry/exposure.ts';
import { indexConstructions } from './u-value.ts';
import { roomLoss, targetTempC } from './room-loss.ts';
import { roomEmitterOutputW } from './emitter-sizing.ts';
import { primaryMassFlowKgS, roomMassFlowKgS } from './mass-flow.ts';
import { computeSection, worstPathDropKpa } from './pipe-hydraulics.ts';

/** A room with its wall segments / exposures recomputed from geometry. */
function effectiveRoom(room: Room, others: Room[]): Room {
  const segments = classifyRoomWalls(room, others);
  return {
    ...room,
    walls: {
      north: { ...room.walls.north, segments: segments.north },
      east: { ...room.walls.east, segments: segments.east },
      south: { ...room.walls.south, segments: segments.south },
      west: { ...room.walls.west, segments: segments.west },
    },
  };
}

/** Per-room thermal results for a project at a given outdoor temperature. */
function roomResults(
  project: Project,
  design: DesignConditions,
): Map<string, RoomResult> {
  const constructions = indexConstructions(project.library.constructions);
  const emitterTypes = new Map(
    project.library.emitterTypes.map((t) => [t.id, t]),
  );
  const deltaTfr = project.design.flowTempC - project.design.returnTempC;
  const results = new Map<string, RoomResult>();

  for (const floor of project.floors) {
    const above = floorAbove(project.floors, floor.level);
    const below = floorBelow(project.floors, floor.level);
    const others = floor.rooms;

    for (const room of floor.rooms) {
      const eff = effectiveRoom(room, others);
      const ceiling = ceilingExposure(room, above);
      const floorExp = floorExposure(room, below);
      // Reflect the recomputed exposure so fabric-loss counts the right elements.
      eff.ceiling = { ...room.ceiling, exposure: ceiling.exposure };
      eff.floor = { ...room.floor, exposure: floorExp.exposure };

      const loss = roomLoss(eff, {
        constructions,
        design,
        ceilingExposedAreaM2:
          ceiling.exposure === 'external' ? ceiling.exposedAreaM2 : 0,
        floorExposedAreaM2:
          floorExp.exposure === 'external' ? floorExp.exposedAreaM2 : 0,
      });

      const roomTemp = targetTempC(room, design);
      const placed = floor.emitters.filter((e) => e.roomId === room.id);
      const emitterOutputW = roomEmitterOutputW(
        placed,
        emitterTypes,
        project.design,
        roomTemp,
      );

      results.set(room.id, {
        roomId: room.id,
        ...loss,
        emitterOutputW,
        undersized: loss.totalLossW > 0 && emitterOutputW < loss.totalLossW,
        massFlowKgS: roomMassFlowKgS(loss.totalLossW, deltaTfr),
      });
    }
  }
  return results;
}

/** Compute the full system result for a project. */
export function computeProject(project: Project): SystemResult {
  const rooms = [...roomResults(project, project.design).values()];
  const totalLossW = rooms.reduce((sum, r) => sum + r.totalLossW, 0);
  const deltaTfr = project.design.flowTempC - project.design.returnTempC;

  const pipes = pipeResults(project);
  const dropById = new Map(pipes.map((p) => [p.sectionId, p.pressureDropKpa]));

  return {
    totalLossW,
    primaryMassFlowKgS: primaryMassFlowKgS(totalLossW, deltaTfr),
    rooms,
    pipes,
    worstPathDropKpa: worstPathDropKpa(project.pipework, dropById),
  };
}

/** Per-section pipe results. v1 assigns each section the primary mass flow. */
function pipeResults(project: Project): PipeResult[] {
  const rooms = [...roomResults(project, project.design).values()];
  const totalLossW = rooms.reduce((sum, r) => sum + r.totalLossW, 0);
  const deltaTfr = project.design.flowTempC - project.design.returnTempC;
  const primary = primaryMassFlowKgS(totalLossW, deltaTfr);

  const nodes = new Map<string, PipeNode>(
    project.pipework.nodes.map((n) => [n.id, n]),
  );
  return project.pipework.sections.map((section) => {
    const lengthM = sectionLengthM(section, nodes);
    return computeSection(section, primary, lengthM);
  });
}

function sectionLengthM(
  section: Parameters<typeof computeSection>[0],
  nodes: Map<string, PipeNode>,
): number {
  if (section.isRiser) return mmToM(section.riserSpanMm ?? 0);
  const a = nodes.get(section.fromNodeId);
  const b = nodes.get(section.toNodeId);
  if (!a || !b) return 0;
  return mmToM(Math.hypot(b.at.xMm - a.at.xMm, b.at.yMm - a.at.yMm));
}

/** Whole-house loss across a range of outdoor temperatures (for the chart). */
export function lossVsOutdoor(
  project: Project,
  outdoorTempsC: number[],
): { tempC: number; totalLossW: number }[] {
  return outdoorTempsC.map((tempC) => {
    const design: DesignConditions = { ...project.design, outdoorC: tempC };
    const rooms = roomResults(project, design);
    let totalLossW = 0;
    for (const r of rooms.values()) totalLossW += r.totalLossW;
    return { tempC, totalLossW };
  });
}
