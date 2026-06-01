import { LitElement, html, css } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { StoreController } from '../../state/store-controller.ts';
import type { ConstructionKind } from '../../types/construction.ts';
import { uValue } from '../../calc/u-value.ts';
import '../common/heat-select.ts';

/**
 * Picks a construction from the project library, filtered by kind, and shows
 * its U-value. Emits `value-change` `CustomEvent<string>` with the chosen
 * construction id.
 */
@customElement('heat-construction-picker')
export class HeatConstructionPicker extends LitElement {
  static override styles = css`
    :host {
      display: flex;
      flex-direction: column;
      gap: var(--space-xs);
    }
    .uvalue {
      color: var(--color-muted);
      font-size: 0.75rem;
    }
  `;

  private readonly store = new StoreController(this);

  @property({ type: String }) label = 'Construction';
  @property({ type: String }) value = '';
  /** Construction kinds to offer (e.g. ['ceiling','roof']). */
  @property({ attribute: false }) kinds: ConstructionKind[] = ['wall'];

  override render() {
    const store = this.store.value;
    if (!store) return null;
    const constructions = store.project.library.constructions.filter((c) =>
      this.kinds.includes(c.kind),
    );
    const options = constructions.map((c) => ({ value: c.id, label: c.name }));
    const current = constructions.find((c) => c.id === this.value);
    const u = current ? uValue(current).toFixed(2) : '—';

    return html`
      <heat-select
        label=${this.label}
        .value=${this.value}
        .options=${options}
        @value-change=${(e: CustomEvent<string>) => this.relay(e.detail)}
      ></heat-select>
      <span class="uvalue">U = ${u} W/m²K</span>
    `;
  }

  private relay(id: string): void {
    this.value = id;
    this.dispatchEvent(
      new CustomEvent<string>('value-change', {
        detail: id,
        bubbles: true,
        composed: true,
      }),
    );
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'heat-construction-picker': HeatConstructionPicker;
  }
}
