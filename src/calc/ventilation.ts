/**
 * Ventilation heat loss. ACH is estimated from air permeability (÷20),
 * floored by the room-type minimum and clamped to [ACH_MIN, ACH_MAX]; an
 * explicit `achOverride` wins outright. `Q_vent = 0.33 · ACH · V · ΔT`.
 */
import type { Room } from '../types/rooms.ts';
import {
  ACH_MAX,
  ACH_MIN,
  PERMEABILITY_TO_ACH_DIVISOR,
} from '../constants/standards.ts';
import { VENT_HEAT_FACTOR } from '../constants/physics.ts';
import { ROOM_TYPE_DEFAULTS } from '../data/room-type-defaults.ts';

/** Estimate the air-change rate (ACH) for a room. */
export function estimateAch(room: Room, airPermeabilityM3hm2: number): number {
  if (room.achOverride !== undefined) return room.achOverride;
  const raw = airPermeabilityM3hm2 / PERMEABILITY_TO_ACH_DIVISOR;
  const floored = Math.max(raw, ROOM_TYPE_DEFAULTS[room.type].minAch);
  return clamp(floored, ACH_MIN, ACH_MAX);
}

/** Ventilation loss (W) for a volume at a given ACH and ΔT. */
export function ventLossW(
  volumeM3: number,
  ach: number,
  deltaT: number,
): number {
  return VENT_HEAT_FACTOR * ach * volumeM3 * deltaT;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(Math.max(v, lo), hi);
}
