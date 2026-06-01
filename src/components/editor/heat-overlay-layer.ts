/**
 * Overlay layer (render helper). Read-only computed values drawn over the
 * geometry: per-room heat loss (kW) and — once emitters exist — the RED
 * undersized highlight. `pointer-events: none` so interaction falls through to
 * the geometry layers below.
 */
import { svg, type TemplateResult } from 'lit';
import type { Room } from '../../types/rooms.ts';
import type { RoomResult } from '../../types/results.ts';
import type { ViewBox } from './viewbox.ts';
import { viewScale } from './viewbox.ts';

export interface OverlayLayerProps {
  rooms: Room[];
  results: Map<string, RoomResult>;
  vb: ViewBox;
}

export function renderOverlayLayer(props: OverlayLayerProps): TemplateResult {
  const scale = viewScale(props.vb);
  const font = scale * 13;
  return svg`<g class="overlay-layer" pointer-events="none">
    ${props.rooms.map((room) => {
      const result = props.results.get(room.id);
      if (!result) return null;
      const cx = room.rect.xMm + room.rect.wMm / 2;
      const cy = room.rect.yMm + room.rect.hMm / 2;
      const kw = (result.totalLossW / 1000).toFixed(2);
      const color = result.undersized
        ? 'var(--color-undersized)'
        : 'var(--color-accent)';
      return svg`<text
        x=${cx} y=${cy + font * 2.6} text-anchor="middle"
        font-size=${font} font-weight="600" fill=${color}
      >${kw} kW</text>`;
    })}
  </g>`;
}
