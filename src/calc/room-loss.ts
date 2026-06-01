/**
 * Whole-room heat loss = fabric + ventilation. ΔT = targetTempC − outdoorC,
 * where the target comes from the room override → room-type default → design
 * indoor default.
 */
import type { Construction } from '../types/construction.ts';
import type { DesignConditions } from '../types/project.ts';
import type { Room } from '../types/rooms.ts';
import type { RoomResult } from '../types/results.ts';
import { areaM2 } from '../geometry/rect.ts';
import { mmToM } from '../constants/units.ts';
import { ROOM_TYPE_DEFAULTS } from '../data/room-type-defaults.ts';
import { fabricLossW } from './fabric-loss.ts';
import { estimateAch, ventLossW } from './ventilation.ts';

export interface RoomLossContext {
  constructions: Map<string, Construction>;
  design: DesignConditions;
  ceilingExposedAreaM2: number;
  floorExposedAreaM2: number;
}

/** Resolve a room's design target temperature (°C). */
export function targetTempC(room: Room, design: DesignConditions): number {
  return (
    room.targetTempC ??
    ROOM_TYPE_DEFAULTS[room.type].targetTempC ??
    design.indoorDefaultC
  );
}

/** The thermal fields of a `RoomResult` (loss, ACH, volume). */
export type RoomLossResult = Pick<
  RoomResult,
  'fabricLossW' | 'ventLossW' | 'totalLossW' | 'achUsed' | 'volumeM3'
>;

/** Compute fabric + ventilation loss for a room. */
export function roomLoss(room: Room, ctx: RoomLossContext): RoomLossResult {
  const deltaT = targetTempC(room, ctx.design) - ctx.design.outdoorC;
  const volumeM3 = areaM2(room.rect) * mmToM(room.wallHeightMm);
  const achUsed = estimateAch(room, ctx.design.airPermeabilityM3hm2);

  const fabric = fabricLossW(room, {
    constructions: ctx.constructions,
    deltaT,
    ceilingExposedAreaM2: ctx.ceilingExposedAreaM2,
    floorExposedAreaM2: ctx.floorExposedAreaM2,
  });
  const vent = ventLossW(volumeM3, achUsed, deltaT);

  return {
    fabricLossW: fabric,
    ventLossW: vent,
    totalLossW: fabric + vent,
    achUsed,
    volumeM3,
  };
}
