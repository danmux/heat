import { LitElement, html, css } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { StoreController } from '../../state/store-controller.ts';
import type { EmitterKind, EmitterType } from '../../types/emitters.ts';
import { newId } from '../../utils/id.ts';
import { modalStyles } from '../dialogs/modal-styles.ts';

const KINDS: EmitterKind[] = [
  'radiator',
  'aluminium',
  'underfloor',
  'fan-coil',
];

/** Editor for the emitter type library (rated output + rating ΔT). */
@customElement('heat-emitter-library')
export class HeatEmitterLibrary extends LitElement {
  static override styles = [
    modalStyles,
    css`
      table {
        width: 100%;
        border-collapse: collapse;
        font-size: 0.85rem;
      }
      th,
      td {
        padding: var(--space-xs) 4px;
        text-align: left;
      }
      th {
        color: var(--color-muted);
      }
      input,
      select {
        background: var(--color-bg);
        color: var(--color-text);
        border: 1px solid var(--color-border);
        border-radius: var(--radius);
        padding: 2px 4px;
        font: inherit;
        width: 100%;
      }
      input.num {
        width: 6rem;
      }
    `,
  ];

  private readonly store = new StoreController(this);
  @property({ type: Boolean }) open = false;

  private get types(): EmitterType[] {
    return this.store.value?.project.library.emitterTypes ?? [];
  }

  override render() {
    if (!this.open) return null;
    return html`
      <div class="backdrop" @click=${this.close}></div>
      <div class="dialog" role="dialog" aria-label="Emitter library">
        <h2>Emitters</h2>
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Kind</th>
              <th>Rated output (W)</th>
              <th>Rating ΔT (K)</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            ${this.types.map((t) => this.renderRow(t))}
          </tbody>
        </table>
        <div class="actions">
          <button @click=${this.create}>+ New emitter</button>
          <button @click=${this.close}>Close</button>
        </div>
      </div>
    `;
  }

  private renderRow(t: EmitterType) {
    const store = this.store.value!;
    const patch = (p: Partial<EmitterType>) => store.updateEmitterType(t.id, p);
    return html`<tr>
      <td>
        <input
          .value=${t.name}
          @change=${(e: Event) =>
            patch({ name: (e.target as HTMLInputElement).value })}
        />
      </td>
      <td>
        <select
          .value=${t.kind}
          @change=${(e: Event) =>
            patch({
              kind: (e.target as HTMLSelectElement).value as EmitterKind,
            })}
        >
          ${KINDS.map(
            (k) =>
              html`<option value=${k} ?selected=${k === t.kind}>${k}</option>`,
          )}
        </select>
      </td>
      <td>
        <input
          class="num"
          type="number"
          step="50"
          .value=${String(t.ratedOutputW)}
          @change=${(e: Event) =>
            patch({
              ratedOutputW: Number((e.target as HTMLInputElement).value),
            })}
        />
      </td>
      <td>
        <input
          class="num"
          type="number"
          step="1"
          .value=${String(t.ratedDeltaT)}
          @change=${(e: Event) =>
            patch({
              ratedDeltaT: Number((e.target as HTMLInputElement).value),
            })}
        />
      </td>
      <td>
        ${t.isStandard
          ? html`<span class="when">std</span>`
          : html`<button @click=${() => store.removeEmitterType(t.id)}>
              ✕
            </button>`}
      </td>
    </tr>`;
  }

  private create(): void {
    const t: EmitterType = {
      id: newId(),
      name: 'New emitter',
      kind: 'radiator',
      ratedOutputW: 1000,
      ratedDeltaT: 50,
      isStandard: false,
    };
    this.store.value?.addEmitterType(t);
  }

  private close(): void {
    this.open = false;
    this.dispatchEvent(
      new CustomEvent('close', { bubbles: true, composed: true }),
    );
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'heat-emitter-library': HeatEmitterLibrary;
  }
}
