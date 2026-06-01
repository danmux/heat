/**
 * Per-room-type defaults: design temperature and a minimum air-change rate.
 * `calc/ventilation.ts` uses the ACH floor here as a lower bound on the
 * permeability estimate (then clamps to [ACH_MIN, ACH_MAX]).
 */
import type { RoomType } from '../types/rooms.ts';

export interface RoomTypeDefault {
  /** Design internal temperature, °C. */
  targetTempC: number;
  /** Minimum air-change rate for the room type (ACH). */
  minAch: number;
}

export const ROOM_TYPE_DEFAULTS: Record<RoomType, RoomTypeDefault> = {
  kitchen: { targetTempC: 18, minAch: 1.5 },
  utility: { targetTempC: 18, minAch: 1.5 },
  bathroom: { targetTempC: 22, minAch: 1.5 },
  living: { targetTempC: 21, minAch: 0.5 },
};

export const DEFAULT_ROOM_TYPE: RoomType = 'living';
