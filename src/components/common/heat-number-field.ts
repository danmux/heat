import { LitElement, html, css } from 'lit';
import { customElement, property } from 'lit/decorators.js';

/**
 * Unit-aware numeric input used by all panels. Emits a `value-change`
 * `CustomEvent<number>` with a plain number when the user commits a value.
 */
@customElement('heat-number-field')
export class HeatNumberField extends LitElement {
  static override styles = css`
    :host {
      display: flex;
      flex-direction: column;
      gap: var(--space-xs);
      font-size: 0.85rem;
    }
    label {
      color: var(--color-muted);
    }
    .control {
      display: flex;
      align-items: center;
      gap: var(--space-xs);
    }
    input {
      flex: 1;
      min-width: 0;
      background: var(--color-bg);
      color: var(--color-text);
      border: 1px solid var(--color-border);
      border-radius: var(--radius);
      padding: var(--space-xs) var(--space-sm);
      font: inherit;
    }
    input:focus-visible {
      outline: 2px solid var(--color-accent);
    }
    .unit {
      color: var(--color-muted);
      min-width: 2.5em;
    }
  `;

  @property({ type: String }) label = '';
  @property({ type: Number }) value = 0;
  @property({ type: String }) unit = '';
  @property({ type: Number }) min?: number;
  @property({ type: Number }) max?: number;
  @property({ type: Number }) step = 1;

  override render() {
    return html`
      ${this.label ? html`<label>${this.label}</label>` : null}
      <div class="control">
        <input
          type="number"
          .value=${String(this.value)}
          min=${this.min ?? ''}
          max=${this.max ?? ''}
          step=${this.step}
          @change=${this.onChange}
        />
        ${this.unit ? html`<span class="unit">${this.unit}</span>` : null}
      </div>
    `;
  }

  private onChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    const next = Number(input.value);
    if (Number.isNaN(next)) {
      input.value = String(this.value);
      return;
    }
    this.value = next;
    this.dispatchEvent(
      new CustomEvent<number>('value-change', {
        detail: next,
        bubbles: true,
        composed: true,
      }),
    );
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'heat-number-field': HeatNumberField;
  }
}
