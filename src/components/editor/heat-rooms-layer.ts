/**
 * Rooms layer (render helper). Draws each room's rectangle, name, and plan
 * dimensions, plus resize handles on the selected room. Geometry elements carry
 * `data-room-id` / `data-handle` so `heat-floor-plan`'s pointer FSM can resolve
 * the target via event delegation within its single shadow root.
 */
import { svg, type TemplateResult } from 'lit';
import type { Room } from '../../types/rooms.ts';
import type { ViewBox } from './viewbox.ts';
import { viewScale } from './viewbox.ts';
import { right, bottom } from '../../geometry/rect.ts';

export interface RoomsLayerProps {
  rooms: Room[];
  selectedId?: string;
  vb: ViewBox;
}

export type HandleId = 'nw' | 'ne' | 'se' | 'sw';

/** Render every room on the active floor. */
export function renderRoomsLayer(props: RoomsLayerProps): TemplateResult {
  const scale = viewScale(props.vb);
  return svg`<g class="rooms-layer">
    ${props.rooms.map((room) => renderRoom(room, room.id === props.selectedId, scale))}
  </g>`;
}

function renderRoom(
  room: Room,
  selected: boolean,
  scale: number,
): TemplateResult {
  const { xMm, yMm, wMm, hMm } = room.rect;
  const cx = xMm + wMm / 2;
  const cy = yMm + hMm / 2;
  const font = scale * 13;
  const stroke = scale * (selected ? 3 : 1.5);
  const dims = `${(wMm / 1000).toFixed(2)} × ${(hMm / 1000).toFixed(2)} m`;

  return svg`<g class="room" data-room-id=${room.id}>
    <rect
      data-room-id=${room.id}
      x=${xMm} y=${yMm} width=${wMm} height=${hMm}
      fill=${selected ? 'rgba(45,212,191,0.10)' : 'rgba(155,176,193,0.06)'}
      stroke=${selected ? 'var(--color-selected)' : 'var(--color-muted)'}
      stroke-width=${stroke}
    />
    <text
      x=${cx} y=${cy} text-anchor="middle"
      font-size=${font} fill="var(--color-text)" pointer-events="none"
    >${room.name}</text>
    <text
      x=${cx} y=${cy + font * 1.3} text-anchor="middle"
      font-size=${font * 0.8} fill="var(--color-muted)" pointer-events="none"
    >${dims}</text>
    ${selected ? renderHandles(room, scale) : null}
  </g>`;
}

function renderHandles(room: Room, scale: number): TemplateResult {
  const s = scale * 7;
  const corners: { id: HandleId; x: number; y: number }[] = [
    { id: 'nw', x: room.rect.xMm, y: room.rect.yMm },
    { id: 'ne', x: right(room.rect), y: room.rect.yMm },
    { id: 'se', x: right(room.rect), y: bottom(room.rect) },
    { id: 'sw', x: room.rect.xMm, y: bottom(room.rect) },
  ];
  return svg`${corners.map(
    (c) => svg`<rect
      class="handle"
      data-room-id=${room.id}
      data-handle=${c.id}
      x=${c.x - s} y=${c.y - s} width=${s * 2} height=${s * 2}
      fill="var(--color-selected)" stroke="var(--color-bg)" stroke-width=${scale}
    />`,
  )}`;
}
