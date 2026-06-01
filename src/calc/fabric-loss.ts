/**
 * Fabric heat loss for a room: `Σ (U · A · ΔT)` over the **external** wall
 * segments, the openings sitting on them, and any exposed floor/ceiling/roof.
 * Party/internal elements are excluded (heat flow to adjacent heated space ≈ 0
 * in v1). Opening areas are subtracted from their host wall area.
 *
 * The exposed floor/ceiling areas (which may be partial) are supplied by the
 * caller — `calc/aggregate.ts` computes them with `geometry/exposure.ts`.
 */
import type { Construction } from '../types/construction.ts';
import type { Room } from '../types/rooms.ts';
import { WALL_SIDES } from '../types/geometry.ts';
import { mm2ToM2, mmToM } from '../constants/units.ts';
import { uValue } from './u-value.ts';

export interface FabricContext {
  constructions: Map<string, Construction>;
  deltaT: number;
  /** Exposed ceiling area (m²); 0 when the ceiling is internal. */
  ceilingExposedAreaM2: number;
  /** Exposed floor area (m²); 0 when the floor is internal. */
  floorExposedAreaM2: number;
}

/** Total fabric loss (W) for the room under the supplied context. */
export function fabricLossW(room: Room, ctx: FabricContext): number {
  return (
    wallsLossW(room, ctx) +
    elementLossW(room.ceiling.constructionId, ctx.ceilingExposedAreaM2, ctx) +
    elementLossW(room.floor.constructionId, ctx.floorExposedAreaM2, ctx)
  );
}

function wallsLossW(room: Room, ctx: FabricContext): number {
  let loss = 0;
  const heightM = mmToM(room.wallHeightMm);

  for (const side of WALL_SIDES) {
    const wall = room.walls[side];
    const defaultU = uForId(wall.constructionId, ctx, wall.thicknessMm);

    for (const seg of wall.segments) {
      if (seg.exposure !== 'external') continue;
      const u = seg.constructionOverrideId
        ? uForId(seg.constructionOverrideId, ctx, wall.thicknessMm)
        : defaultU;
      const grossM2 = mmToM(seg.endMm - seg.startMm) * heightM;

      let openingAreaM2 = 0;
      for (const opening of wall.openings) {
        const centre = opening.offsetMm + opening.widthMm / 2;
        if (centre < seg.startMm || centre > seg.endMm) continue;
        const areaM2 = mm2ToM2(opening.widthMm * opening.heightMm);
        openingAreaM2 += areaM2;
        loss += uForId(opening.constructionId, ctx) * areaM2 * ctx.deltaT;
      }

      const netM2 = Math.max(0, grossM2 - openingAreaM2);
      loss += u * netM2 * ctx.deltaT;
    }
  }
  return loss;
}

function elementLossW(
  constructionId: string,
  exposedAreaM2: number,
  ctx: FabricContext,
): number {
  if (exposedAreaM2 <= 0) return 0;
  return uForId(constructionId, ctx) * exposedAreaM2 * ctx.deltaT;
}

function uForId(
  id: string,
  ctx: FabricContext,
  thicknessOverrideMm?: number,
): number {
  const c = ctx.constructions.get(id);
  return c ? uValue(c, thicknessOverrideMm) : 0;
}
