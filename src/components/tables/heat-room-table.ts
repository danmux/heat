import { LitElement, html, css } from 'lit';
import { customElement } from 'lit/decorators.js';
import {
  StoreController,
  EditorController,
} from '../../state/store-controller.ts';
import type { RoomResult } from '../../types/results.ts';
import { areaM2 } from '../../geometry/rect.ts';
import { formatAreaM2, formatKw } from '../../utils/format.ts';

/**
 * Live room list, built up during editing. One row per room across all floors
 * (name, type, area, ACH). Clicking a row selects the room and switches to its
 * floor. The heat-loss column is added in Phase 4.
 */
@customElement('heat-room-table')
export class HeatRoomTable extends LitElement {
  static override styles = css`
    :host {
      display: block;
      overflow: auto;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 0.85rem;
    }
    th,
    td {
      text-align: left;
      padding: var(--space-xs) var(--space-sm);
      border-bottom: 1px solid var(--color-border);
      white-space: nowrap;
    }
    th {
      color: var(--color-muted);
      font-weight: 600;
    }
    td.num {
      text-align: right;
      font-variant-numeric: tabular-nums;
    }
    tr.room {
      cursor: pointer;
    }
    tr.room:hover td {
      background: var(--color-surface-2);
    }
    tr.selected td {
      background: var(--color-surface-2);
    }
    tfoot td {
      font-weight: 600;
      border-top: 2px solid var(--color-border);
    }
    td.undersized {
      color: var(--color-undersized);
      font-weight: 600;
    }
    .empty {
      color: var(--color-muted);
      padding: var(--space-md);
    }
  `;

  private readonly store = new StoreController(this);
  private readonly editor = new EditorController(this);

  override render() {
    const store = this.store.value;
    if (!store) return null;
    const results = new Map<string, RoomResult>(
      store.results().rooms.map((r) => [r.roomId, r]),
    );
    const selectedId = this.editor.value?.selection?.id;

    const rows = store.project.floors
      .slice()
      .sort((a, b) => a.level - b.level)
      .flatMap((floor) =>
        floor.rooms.map((room) => ({
          floor,
          room,
          result: results.get(room.id),
        })),
      );

    if (rows.length === 0) {
      return html`<p class="empty">
        No rooms yet — pick the “Draw room” tool and drag on the plan.
      </p>`;
    }

    return html`
      <table>
        <thead>
          <tr>
            <th>Floor</th>
            <th>Room</th>
            <th>Type</th>
            <th class="num">Area</th>
            <th class="num">ACH</th>
            <th class="num">Loss</th>
            <th class="num">Emitter</th>
          </tr>
        </thead>
        <tbody>
          ${rows.map(
            ({ floor, room, result }) =>
              html`<tr
                class="room ${room.id === selectedId ? 'selected' : ''}"
                @click=${() => this.selectRoom(floor.level, room.id)}
              >
                <td>${floor.name}</td>
                <td>${room.name}</td>
                <td>${room.type}</td>
                <td class="num">${formatAreaM2(areaM2(room.rect))}</td>
                <td class="num">${result ? result.achUsed.toFixed(2) : '—'}</td>
                <td class="num">
                  ${result ? formatKw(result.totalLossW) : '—'}
                </td>
                <td class="num ${result?.undersized ? 'undersized' : ''}">
                  ${result
                    ? `${formatKw(result.emitterOutputW)}${result.undersized ? ' ⚠' : ''}`
                    : '—'}
                </td>
              </tr>`,
          )}
        </tbody>
        <tfoot>
          <tr>
            <td colspan="5">Whole house</td>
            <td class="num">${formatKw(store.results().totalLossW)}</td>
            <td></td>
          </tr>
        </tfoot>
      </table>
    `;
  }

  private selectRoom(level: number, roomId: string): void {
    const editor = this.editor.value;
    if (!editor) return;
    if (editor.activeFloorLevel !== level) editor.setFloor(level);
    editor.select({ kind: 'room', id: roomId });
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'heat-room-table': HeatRoomTable;
  }
}
