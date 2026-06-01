/**
 * Emitters layer (render helper). Draws placed emitters as radiator glyphs and
 * new-emitter zones as dashed rectangles. Marks carry `data-emitter-id` /
 * `data-zone-id` (+ `data-room-id`) for selection by the editor's pointer FSM.
 */
import { svg, type TemplateResult } from 'lit';
import type {
  EmitterType,
  EmitterZone,
  PlacedEmitter,
} from '../../types/emitters.ts';
import type { ViewBox } from './viewbox.ts';
import {
  viewScale,
  LABEL_FONT_MM,
  EMITTER_W_MM,
  EMITTER_H_MM,
} from './viewbox.ts';

export interface EmittersLayerProps {
  emitters: PlacedEmitter[];
  zones: EmitterZone[];
  types: Map<string, EmitterType>;
  selectedId?: string;
  vb: ViewBox;
}

export function renderEmittersLayer(props: EmittersLayerProps): TemplateResult {
  // `scale` (screen-constant) is only for strokes/dashes; the radiator glyph
  // itself uses fixed model-space dimensions so it scales with the drawing.
  const scale = viewScale(props.vb);
  const w = EMITTER_W_MM;
  const h = EMITTER_H_MM;

  return svg`<g class="emitters-layer">
    ${props.zones.map((zone) => {
      const selected = zone.id === props.selectedId;
      return svg`<rect
        data-room-id=${zone.roomId} data-zone-id=${zone.id}
        x=${zone.rect.xMm} y=${zone.rect.yMm}
        width=${zone.rect.wMm} height=${zone.rect.hMm}
        fill="rgba(96,165,250,0.08)" stroke="var(--color-party)"
        stroke-width=${scale * (selected ? 3 : 1.5)} stroke-dasharray=${scale * 8}
      />`;
    })}
    ${props.emitters.map((emitter) => {
      const type = props.types.get(emitter.typeId);
      const selected = emitter.id === props.selectedId;
      const color =
        type?.kind === 'underfloor' ? 'var(--color-party)' : 'var(--color-ok)';
      return svg`<g data-room-id=${emitter.roomId} data-emitter-id=${emitter.id}>
        <rect
          data-emitter-id=${emitter.id}
          x=${emitter.at.xMm - w / 2} y=${emitter.at.yMm - h / 2}
          width=${w} height=${h} rx=${h * 0.1}
          fill=${color} fill-opacity="0.85"
          stroke=${selected ? 'var(--color-selected)' : 'var(--color-bg)'}
          stroke-width=${scale * (selected ? 3 : 1)}
        />
        ${
          type
            ? svg`<text x=${emitter.at.xMm} y=${emitter.at.yMm + h * 0.9}
              text-anchor="middle" font-size=${LABEL_FONT_MM * 0.7}
              fill="var(--color-muted)" pointer-events="none"
            >${type.name}${emitter.countOrLengthOverride && emitter.countOrLengthOverride !== 1 ? ` ×${emitter.countOrLengthOverride}` : ''}</text>`
            : null
        }
      </g>`;
    })}
  </g>`;
}
