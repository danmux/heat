/**
 * Openings layer (render helper). Draws windows and doors as marks along their
 * host wall. Each mark carries `data-opening-id` / `data-room-id` so the editor
 * can select it. Windows render cyan, doors amber; the selected opening is
 * outlined.
 */
import { svg, type TemplateResult } from 'lit';
import type { Room } from '../../types/rooms.ts';
import { WALL_SIDES } from '../../types/geometry.ts';
import type { ViewBox } from './viewbox.ts';
import { viewScale } from './viewbox.ts';
import { wallLine } from '../../geometry/segments.ts';

export interface OpeningsLayerProps {
  rooms: Room[];
  selectedId?: string;
  vb: ViewBox;
}

export function renderOpeningsLayer(props: OpeningsLayerProps): TemplateResult {
  const scale = viewScale(props.vb);
  return svg`<g class="openings-layer">
    ${props.rooms.flatMap((room) =>
      WALL_SIDES.flatMap((side) =>
        room.walls[side].openings.map((opening) => {
          const line = wallLine(room.rect, side);
          const a = line.fromMm + opening.offsetMm;
          const b = line.fromMm + opening.offsetMm + opening.widthMm;
          const [x1, y1, x2, y2] =
            line.orientation === 'h'
              ? [a, line.constMm, b, line.constMm]
              : [line.constMm, a, line.constMm, b];
          const selected = opening.id === props.selectedId;
          const color =
            opening.kind === 'window'
              ? 'var(--color-party)'
              : 'var(--color-warn)';
          return svg`<line
            data-room-id=${room.id} data-opening-id=${opening.id}
            x1=${x1} y1=${y1} x2=${x2} y2=${y2}
            stroke=${color} stroke-width=${scale * (selected ? 8 : 5)}
            stroke-linecap="butt" opacity=${selected ? 1 : 0.85}
          />`;
        }),
      ),
    )}
  </g>`;
}
