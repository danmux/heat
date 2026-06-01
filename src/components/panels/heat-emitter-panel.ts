import { LitElement, html, css } from 'lit';
import { customElement } from 'lit/decorators.js';
import {
  StoreController,
  EditorController,
} from '../../state/store-controller.ts';
import type { PlacedEmitter } from '../../types/emitters.ts';
import type { Room } from '../../types/rooms.ts';
import { correctedOutputW, meanWaterTempC } from '../../calc/emitter-sizing.ts';
import { targetTempC } from '../../calc/room-loss.ts';
import { formatKw } from '../../utils/format.ts';
import '../common/heat-number-field.ts';
import '../common/heat-select.ts';

/** Contextual panel for a selected emitter or emitter zone. */
@customElement('heat-emitter-panel')
export class HeatEmitterPanel extends LitElement {
  static override styles = css`
    :host {
      display: flex;
      flex-direction: column;
      gap: var(--space-md);
    }
    h3 {
      margin: 0;
      font-size: 0.95rem;
    }
    .stat {
      font-size: 0.85rem;
      color: var(--color-muted);
    }
    .undersized {
      color: var(--color-undersized);
      font-weight: 600;
    }
    .ok {
      color: var(--color-ok);
      font-weight: 600;
    }
    button.delete {
      align-self: flex-start;
      background: transparent;
      color: var(--color-undersized);
      border: 1px solid var(--color-undersized);
      border-radius: var(--radius);
      padding: var(--space-xs) var(--space-md);
      font: inherit;
      cursor: pointer;
    }
  `;

  private readonly store = new StoreController(this);
  private readonly editor = new EditorController(this);

  override render() {
    const sel = this.editor.value?.selection;
    if (sel?.kind === 'zone') return this.renderZone(sel.id);
    if (sel?.kind === 'emitter') return this.renderEmitter(sel.id);
    return null;
  }

  private renderZone(zoneId: string) {
    const store = this.store.value;
    return html`
      <h3>Emitter zone</h3>
      <p class="stat">A region earmarked for a future emitter.</p>
      <button class="delete" @click=${() => store?.removeZone(zoneId)}>
        Delete zone
      </button>
    `;
  }

  private renderEmitter(emitterId: string) {
    const store = this.store.value;
    if (!store) return null;
    const found = this.findEmitter(emitterId);
    if (!found) return null;
    const { emitter, room } = found;
    const type = store.project.library.emitterTypes.find(
      (t) => t.id === emitter.typeId,
    );
    const typeOptions = store.project.library.emitterTypes.map((t) => ({
      value: t.id,
      label: t.name,
    }));

    const roomTemp = targetTempC(room, store.project.design);
    const deltaT = meanWaterTempC(store.project.design) - roomTemp;
    const single = type ? correctedOutputW(type, deltaT) : 0;
    const multiplier = emitter.countOrLengthOverride ?? 1;

    const result = store.results().rooms.find((r) => r.roomId === room.id);

    return html`
      <h3>Emitter — ${room.name}</h3>
      <heat-select
        label="Type"
        .value=${emitter.typeId}
        .options=${typeOptions}
        @value-change=${(e: CustomEvent<string>) =>
          store.updateEmitter(emitter.id, { typeId: e.detail })}
      ></heat-select>
      <heat-number-field
        label="Count / length multiplier"
        step="0.5"
        .value=${multiplier}
        @value-change=${(e: CustomEvent<number>) =>
          store.updateEmitter(emitter.id, { countOrLengthOverride: e.detail })}
      ></heat-number-field>
      <p class="stat">
        Corrected output at ΔT ${deltaT.toFixed(1)} K:
        <strong>${formatKw(single * multiplier)}</strong>
      </p>
      ${result
        ? html`<p class="stat">
            Room loss ${formatKw(result.totalLossW)} · total emitter output
            ${formatKw(result.emitterOutputW)} —
            <span class=${result.undersized ? 'undersized' : 'ok'}
              >${result.undersized ? 'UNDERSIZED' : 'adequate'}</span
            >
          </p>`
        : null}
      <button class="delete" @click=${() => store.removeEmitter(emitter.id)}>
        Delete emitter
      </button>
    `;
  }

  private findEmitter(
    emitterId: string,
  ): { emitter: PlacedEmitter; room: Room } | undefined {
    for (const floor of this.store.value?.project.floors ?? []) {
      const emitter = floor.emitters.find((e) => e.id === emitterId);
      if (emitter) {
        const room = floor.rooms.find((r) => r.id === emitter.roomId);
        if (room) return { emitter, room };
      }
    }
    return undefined;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'heat-emitter-panel': HeatEmitterPanel;
  }
}
