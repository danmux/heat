import { LitElement, html, css } from 'lit';
import { customElement, property } from 'lit/decorators.js';

export interface SelectOption {
  value: string;
  label: string;
}

/**
 * A small labelled `<select>` wrapper. Emits a `value-change`
 * `CustomEvent<string>` with the chosen option's value.
 */
@customElement('heat-select')
export class HeatSelect extends LitElement {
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
    select {
      background: var(--color-bg);
      color: var(--color-text);
      border: 1px solid var(--color-border);
      border-radius: var(--radius);
      padding: var(--space-xs) var(--space-sm);
      font: inherit;
    }
  `;

  @property({ type: String }) label = '';
  @property({ type: String }) value = '';
  @property({ attribute: false }) options: SelectOption[] = [];

  override render() {
    return html`
      ${this.label ? html`<label>${this.label}</label>` : null}
      <select @change=${this.onChange}>
        ${this.options.map(
          (o) =>
            html`<option value=${o.value} ?selected=${o.value === this.value}>
              ${o.label}
            </option>`,
        )}
      </select>
    `;
  }

  private onChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.value = value;
    this.dispatchEvent(
      new CustomEvent<string>('value-change', {
        detail: value,
        bubbles: true,
        composed: true,
      }),
    );
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'heat-select': HeatSelect;
  }
}
