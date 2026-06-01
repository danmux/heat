import { LitElement, html, css } from 'lit';
import { customElement } from 'lit/decorators.js';
import {
  StoreController,
  EditorController,
} from '../../state/store-controller.ts';
import type { PipeResult } from '../../types/results.ts';
import { formatKw, formatFlow, formatPressure } from '../../utils/format.ts';
import { kgsToLpm } from '../../constants/units.ts';

/**
 * System table: per-room mass flow derived from each room's loss and the
 * flow/return ΔT, with the primary (whole-house) total. Pipe pressure-drop
 * columns are added in Phase 7.
 */
@customElement('heat-system-table')
export class HeatSystemTable extends LitElement {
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
    tr.room:hover td,
    tr.selected td {
      background: var(--color-surface-2);
    }
    tfoot td {
      font-weight: 600;
      border-top: 2px solid var(--color-border);
    }
  `;

  private readonly store = new StoreController(this);
  private readonly editor = new EditorController(this);

  override render() {
    const store = this.store.value;
    if (!store) return null;
    const result = store.results();
    const d = store.project.design;
    const deltaT = d.flowTempC - d.returnTempC;
    const selectedId = this.editor.value?.selection?.id;

    const roomName = (id: string) => {
      for (const f of store.project.floors) {
        const r = f.rooms.find((x) => x.id === id);
        if (r) return r.name;
      }
      return id;
    };

    return html`
      <table>
        <thead>
          <tr>
            <th>Room</th>
            <th class="num">Loss</th>
            <th class="num">Mass flow</th>
            <th class="num">Flow rate</th>
          </tr>
        </thead>
        <tbody>
          ${result.rooms.map(
            (r) =>
              html`<tr
                class="room ${r.roomId === selectedId ? 'selected' : ''}"
                @click=${() =>
                  this.editor.value?.select({ kind: 'room', id: r.roomId })}
              >
                <td>${roomName(r.roomId)}</td>
                <td class="num">${formatKw(r.totalLossW)}</td>
                <td class="num">${r.massFlowKgS.toFixed(4)} kg/s</td>
                <td class="num">${formatFlow(r.massFlowKgS)}</td>
              </tr>`,
          )}
        </tbody>
        <tfoot>
          <tr>
            <td>Primary (ΔT ${deltaT.toFixed(1)} K)</td>
            <td class="num">${formatKw(result.totalLossW)}</td>
            <td class="num">${result.primaryMassFlowKgS.toFixed(4)} kg/s</td>
            <td class="num">
              ${kgsToLpm(result.primaryMassFlowKgS).toFixed(1)} L/min
            </td>
          </tr>
        </tfoot>
      </table>
      ${result.pipes.length > 0 ? this.renderPipes(result.pipes) : null}
    `;
  }

  private renderPipes(pipes: PipeResult[]) {
    const store = this.store.value!;
    return html`
      <table>
        <thead>
          <tr>
            <th>Pipe section</th>
            <th class="num">ID</th>
            <th class="num">Length</th>
            <th class="num">Velocity</th>
            <th class="num">Δp</th>
          </tr>
        </thead>
        <tbody>
          ${pipes.map(
            (p) =>
              html`<tr>
                <td>${p.sectionId.slice(0, 8)}</td>
                <td class="num">${p.idMm.toFixed(1)} mm</td>
                <td class="num">${p.lengthM.toFixed(2)} m</td>
                <td class="num">${p.velocityMS.toFixed(2)} m/s</td>
                <td class="num">${p.pressureDropKpa.toFixed(2)} kPa</td>
              </tr>`,
          )}
        </tbody>
        <tfoot>
          <tr>
            <td colspan="4">Worst-path pressure drop</td>
            <td class="num">
              ${formatPressure(store.results().worstPathDropKpa)}
            </td>
          </tr>
        </tfoot>
      </table>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'heat-system-table': HeatSystemTable;
  }
}
