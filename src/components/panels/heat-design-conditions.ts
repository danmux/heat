import { LitElement, html, css } from 'lit';
import { customElement } from 'lit/decorators.js';
import { StoreController } from '../../state/store-controller.ts';
import type { DesignConditions } from '../../types/project.ts';
import '../common/heat-number-field.ts';

/**
 * Editor for the project's design conditions. Each field writes straight back
 * to the store via `setDesignConditions`, which persists and recomputes.
 */
@customElement('heat-design-conditions')
export class HeatDesignConditions extends LitElement {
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
    .grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: var(--space-sm) var(--space-md);
    }
    .derived {
      color: var(--color-muted);
      font-size: 0.8rem;
    }
  `;

  private readonly store = new StoreController(this);

  override render() {
    const store = this.store.value;
    if (!store) return null;
    const d = store.project.design;
    const deltaT = d.flowTempC - d.returnTempC;

    return html`
      <h3>Design conditions</h3>
      <div class="grid">
        ${this.field(
          'Indoor (default)',
          'indoorDefaultC',
          d.indoorDefaultC,
          '°C',
          0.5,
        )}
        ${this.field('Outdoor (design)', 'outdoorC', d.outdoorC, '°C', 0.5)}
        ${this.field('Flow temp', 'flowTempC', d.flowTempC, '°C', 0.5)}
        ${this.field('Return temp', 'returnTempC', d.returnTempC, '°C', 0.5)}
        ${this.field(
          'Air permeability',
          'airPermeabilityM3hm2',
          d.airPermeabilityM3hm2,
          'm³/h·m²',
          0.5,
        )}
      </div>
      <p class="derived">Flow/return ΔT: ${deltaT.toFixed(1)} K</p>
    `;
  }

  private field(
    label: string,
    key: keyof DesignConditions,
    value: number,
    unit: string,
    step: number,
  ) {
    return html`<heat-number-field
      label=${label}
      .value=${value}
      unit=${unit}
      step=${step}
      @value-change=${(e: CustomEvent<number>) =>
        this.store.value?.setDesignConditions({ [key]: e.detail })}
    ></heat-number-field>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'heat-design-conditions': HeatDesignConditions;
  }
}
