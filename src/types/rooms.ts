/**
 * Floors, rooms, walls, openings, and the ceiling/floor specs.
 *
 * A room is an axis-aligned rectangle with four walls. Wall segments and
 * floor/ceiling exposure are auto-classified (see `src/geometry/`) and stored
 * as a snapshot on the model so the whole tree serializes structurally.
 */
import type { ExposureKind, Rect, WallSide } from './geometry.ts';
import type { PlacedEmitter, EmitterZone } from './emitters.ts';

export type RoomType = 'kitchen' | 'utility' | 'bathroom' | 'living';

export interface Floor {
  id: string;
  /** Display name, e.g. "Ground", "First". */
  name: string;
  /** 0,1,2 — drives vertical stacking for exposure detection. */
  level: number;
  /** Floor-to-floor height (mm); used for riser lengths. */
  floorToFloorMm: number;
  rooms: Room[];
  emitters: PlacedEmitter[];
  emitterZones: EmitterZone[];
}

export interface Room {
  id: string;
  name: string;
  type: RoomType;
  /** Position + plan dimensions (mm). */
  rect: Rect;
  wallHeightMm: number;
  /** Target temperature override; else room-type / design default. */
  targetTempC?: number;
  /** Air-change override; else estimated from air permeability. */
  achOverride?: number;
  walls: Record<WallSide, Wall>;
  ceiling: CeilingSpec;
  floor: FloorSpec;
}

export interface Wall {
  /** Default construction for the whole wall. */
  constructionId: string;
  /** Only meaningful for 'solid' constructions. */
  thicknessMm?: number;
  /** Computed by adjacency; persisted snapshot covering [0, wallLength]. */
  segments: WallSegment[];
  openings: Opening[];
}

export interface WallSegment {
  /** Position along the wall (mm from its start corner). */
  startMm: number;
  endMm: number;
  /** Auto-detected (see `geometry/adjacency.ts`). */
  exposure: ExposureKind;
  /** For party/internal segments. */
  adjacentRoomId?: string;
  constructionOverrideId?: string;
}

export type OpeningKind = 'window' | 'door';

export interface Opening {
  id: string;
  kind: OpeningKind;
  side: WallSide;
  /** Position along the wall (mm). */
  offsetMm: number;
  widthMm: number;
  heightMm: number;
  /** Window/door construction (U-value). */
  constructionId: string;
}

export type CeilingShape = 'flat' | 'fully-sloped' | 'sloped-with-knee-walls';

export type InsulationLocation =
  | 'at-ceiling'
  | 'between-rafters'
  | 'between-joists'
  | 'both';

export interface CeilingSpec {
  isExternalRoof: boolean;
  /** Only meaningful when an external roof. */
  shape: CeilingShape;
  /** Ceiling or roof construction. */
  constructionId: string;
  insulationLocation?: InsulationLocation;
  /** Auto: external if no room above or marked roof. */
  exposure: ExposureKind;
}

export interface FloorSpec {
  constructionId: string;
  /** Auto: external (ground/exposed) if nothing below. */
  exposure: ExposureKind;
}
