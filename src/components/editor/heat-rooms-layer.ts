/**
 * Rooms layer (render helper). Draws each room's rectangle, name, and plan
 * dimensions; overlays each wall's segments coloured by exposure
 * (external / party / internal); and draws resize handles on the selected room.
 * Geometry elements carry `data-room-id` / `data-handle` so the editor's
 * pointer FSM can resolve targets via event delegation in its shadow root.
 */
import { svg, type TemplateResult } from 'lit';
import type { ExposureKind, WallSide } from '../../types/geometry.ts';
import { WALL_SIDES } from '../../types/geometry.ts';
import type { Room, WallSegment } from '../../types/rooms.ts';
import type { ViewBox } from './viewbox.ts';
import { viewScale, LABEL_FONT_MM } from './viewbox.ts';
import { right, bottom } from '../../geometry/rect.ts';
import { wallLine } from '../../geometry/segments.ts';

export interface RoomsLayerProps {
  rooms: Room[];
  selectedId?: string;
  vb: ViewBox;
}

export type HandleId = 'nw' | 'ne' | 'se' | 'sw';

const EXPOSURE_COLOR: Record<ExposureKind, string> = {
  external: 'var(--color-external)',
  party: 'var(--color-party)',
  internal: 'var(--color-internal)',
};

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
  // Labels use a fixed model-space size so they scale with the drawing on zoom.
  const font = LABEL_FONT_MM;
  const dims = `${(wMm / 1000).toFixed(2)} × ${(hMm / 1000).toFixed(2)} m`;

  return svg`<g class="room" data-room-id=${room.id}>
    <rect
      data-room-id=${room.id}
      x=${xMm} y=${yMm} width=${wMm} height=${hMm}
      fill=${selected ? 'rgba(45,212,191,0.10)' : 'rgba(155,176,193,0.05)'}
      stroke="none"
    />
    ${WALL_SIDES.map((side) => renderWall(room, side, scale, selected))}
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

/** Draw each wall side's segments as exposure-coloured lines. */
function renderWall(
  room: Room,
  side: WallSide,
  scale: number,
  selected: boolean,
): TemplateResult {
  const line = wallLine(room.rect, side);
  const width = scale * (selected ? 3 : 2);
  const segments =
    room.walls[side].segments.length > 0
      ? room.walls[side].segments
      : ([
          { startMm: 0, endMm: line.lengthMm, exposure: 'external' },
        ] as WallSegment[]);

  return svg`${segments.map((seg) => {
    const [x1, y1, x2, y2] =
      line.orientation === 'h'
        ? [
            line.fromMm + seg.startMm,
            line.constMm,
            line.fromMm + seg.endMm,
            line.constMm,
          ]
        : [
            line.constMm,
            line.fromMm + seg.startMm,
            line.constMm,
            line.fromMm + seg.endMm,
          ];
    return svg`<line
      data-room-id=${room.id}
      x1=${x1} y1=${y1} x2=${x2} y2=${y2}
      stroke=${EXPOSURE_COLOR[seg.exposure]} stroke-width=${width}
      stroke-linecap="square"
    />`;
  })}`;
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
