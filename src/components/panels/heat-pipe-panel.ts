import { LitElement, html, css } from 'lit';
import { customElement } from 'lit/decorators.js';
import {
  StoreController,
  EditorController,
} from '../../state/store-controller.ts';
import type {
  PipeFunction,
  PipeMaterial,
  PipeSection,
} from '../../types/pipework.ts';
import { PIPE_OD_OPTIONS } from '../../data/pipe-materials.ts';
import { formatPressure } from '../../utils/format.ts';
import '../common/heat-number-field.ts';
import '../common/heat-select.ts';

const MATERIALS: PipeMaterial[] = ['copper', 'pex', 'pe-rt', 'steel'];
const FUNCTIONS: { value: PipeFunction; label: string }[] = [
  { value: 'flow-and-return', label: 'Flow & return' },
  { value: 'flow-only', label: 'Flow only' },
];

/** Contextual panel for a selected pipe section. */
@customElement('heat-pipe-panel')
export class HeatPipePanel extends LitElement {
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
    label.check {
      display: flex;
      align-items: center;
      gap: var(--space-sm);
      font-size: 0.85rem;
      color: var(--color-muted);
    }
    .stats {
      font-size: 0.8rem;
      color: var(--color-muted);
      line-height: 1.5;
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

  private get section(): PipeSection | undefined {
    const sel = this.editor.value?.selection;
    if (sel?.kind !== 'section') return undefined;
    return this.store.value?.project.pipework.sections.find(
      (s) => s.id === sel.id,
    );
  }

  override render() {
    const section = this.section;
    const store = this.store.value;
    if (!section || !store) return null;
    const set = (patch: Partial<PipeSection>) =>
      store.updatePipeSection(section.id, patch);
    const odOptions = PIPE_OD_OPTIONS[section.material].map((od) => ({
      value: String(od),
      label: `${od} mm`,
    }));
    const result = store
      .results()
      .pipes.find((p) => p.sectionId === section.id);

    return html`
      <h3>Pipe section</h3>
      <heat-select
        label="Material"
        .value=${section.material}
        .options=${MATERIALS.map((m) => ({ value: m, label: m }))}
        @value-change=${(e: CustomEvent<string>) =>
          set({
            material: e.detail as PipeMaterial,
            externalDiameterMm: PIPE_OD_OPTIONS[e.detail as PipeMaterial][0],
          })}
      ></heat-select>
      <heat-select
        label="External diameter"
        .value=${String(section.externalDiameterMm)}
        .options=${odOptions}
        @value-change=${(e: CustomEvent<string>) =>
          set({ externalDiameterMm: Number(e.detail) })}
      ></heat-select>
      <heat-select
        label="Function"
        .value=${section.function}
        .options=${FUNCTIONS}
        @value-change=${(e: CustomEvent<string>) =>
          set({ function: e.detail as PipeFunction })}
      ></heat-select>
      <heat-number-field
        label="Fittings allowance"
        unit="%"
        step="5"
        .value=${section.fittingsAllowancePct}
        @value-change=${(e: CustomEvent<number>) =>
          set({ fittingsAllowancePct: e.detail })}
      ></heat-number-field>
      <label class="check">
        <input
          type="checkbox"
          .checked=${section.isRiser ?? false}
          @change=${(e: Event) =>
            set({ isRiser: (e.target as HTMLInputElement).checked })}
        />
        Vertical riser (between floors)
      </label>
      ${section.isRiser
        ? html`<heat-number-field
            label="Riser span"
            unit="mm"
            step="100"
            .value=${section.riserSpanMm ?? 2700}
            @value-change=${(e: CustomEvent<number>) =>
              set({ riserSpanMm: e.detail })}
          ></heat-number-field>`
        : null}
      ${result
        ? html`<div class="stats">
            ID ${result.idMm.toFixed(1)} mm · length
            ${result.lengthM.toFixed(2)} m<br />
            velocity ${result.velocityMS.toFixed(2)} m/s · Re
            ${result.reynolds.toFixed(0)}<br />
            drop ${formatPressure(result.pressureDropKpa)}
          </div>`
        : null}
      <button
        class="delete"
        @click=${() => store.removePipeSection(section.id)}
      >
        Delete section
      </button>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'heat-pipe-panel': HeatPipePanel;
  }
}
