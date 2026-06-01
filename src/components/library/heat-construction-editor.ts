import { LitElement, html, css } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { StoreController } from '../../state/store-controller.ts';
import type {
  BuildUpType,
  Construction,
  ConstructionKind,
  Layer,
} from '../../types/construction.ts';
import { uValue } from '../../calc/u-value.ts';
import { newId } from '../../utils/id.ts';
import { modalStyles } from '../dialogs/modal-styles.ts';

const KIND_OPTIONS: ConstructionKind[] = [
  'wall',
  'door',
  'window',
  'floor',
  'ceiling',
  'roof',
];

/**
 * The construction library with a layer-by-layer build-up editor. Lists every
 * construction with its U-value; lets the user create, edit (name, kind,
 * build-up, surface resistances, layers, fixed U-value), and delete entries.
 */
@customElement('heat-construction-editor')
export class HeatConstructionEditor extends LitElement {
  static override styles = [
    modalStyles,
    css`
      .dialog {
        width: min(56rem, 95vw);
      }
      .cols {
        display: grid;
        grid-template-columns: 16rem 1fr;
        gap: var(--space-md);
        min-height: 22rem;
      }
      .list {
        border-right: 1px solid var(--color-border);
        padding-right: var(--space-md);
        overflow-y: auto;
        max-height: 60vh;
      }
      .item {
        padding: var(--space-xs) var(--space-sm);
        border-radius: var(--radius);
        cursor: pointer;
      }
      .item.active {
        background: var(--color-surface-2);
        color: var(--color-accent);
      }
      .item .u {
        color: var(--color-muted);
        font-size: 0.75rem;
      }
      .editor {
        display: flex;
        flex-direction: column;
        gap: var(--space-sm);
        overflow-y: auto;
        max-height: 60vh;
      }
      label {
        font-size: 0.8rem;
        color: var(--color-muted);
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      input,
      select {
        background: var(--color-bg);
        color: var(--color-text);
        border: 1px solid var(--color-border);
        border-radius: var(--radius);
        padding: var(--space-xs) var(--space-sm);
        font: inherit;
      }
      .row {
        display: flex;
        gap: var(--space-sm);
      }
      .row > * {
        flex: 1;
      }
      table {
        width: 100%;
        border-collapse: collapse;
        font-size: 0.8rem;
      }
      th,
      td {
        padding: 2px 4px;
        text-align: left;
      }
      .uvalue {
        font-weight: 600;
        color: var(--color-accent);
      }
    `,
  ];

  private readonly store = new StoreController(this);
  @property({ type: Boolean }) open = false;
  @state() private selectedId?: string;

  private get constructions(): Construction[] {
    return this.store.value?.project.library.constructions ?? [];
  }

  private get selected(): Construction | undefined {
    return this.constructions.find((c) => c.id === this.selectedId);
  }

  override render() {
    if (!this.open) return null;
    return html`
      <div class="backdrop" @click=${this.close}></div>
      <div class="dialog" role="dialog" aria-label="Constructions">
        <h2>Constructions</h2>
        <div class="cols">
          <div class="list">
            ${this.constructions.map(
              (c) =>
                html`<div
                  class="item ${c.id === this.selectedId ? 'active' : ''}"
                  @click=${() => (this.selectedId = c.id)}
                >
                  <div>${c.name}</div>
                  <div class="u">${c.kind} · U = ${uValue(c).toFixed(2)}</div>
                </div>`,
            )}
            <button @click=${this.create}>+ New construction</button>
          </div>
          <div class="editor">${this.renderEditor()}</div>
        </div>
        <div class="actions">
          <button @click=${this.close}>Close</button>
        </div>
      </div>
    `;
  }

  private renderEditor() {
    const c = this.selected;
    if (!c) {
      return html`<p style="color: var(--color-muted)">
        Select a construction to edit, or create a new one.
      </p>`;
    }
    const patch = (p: Partial<Construction>) =>
      this.store.value?.updateConstruction(c.id, p);

    return html`
      <label
        >Name
        <input
          .value=${c.name}
          @change=${(e: Event) =>
            patch({ name: (e.target as HTMLInputElement).value })}
      /></label>
      <div class="row">
        <label
          >Kind
          <select
            .value=${c.kind}
            @change=${(e: Event) =>
              patch({
                kind: (e.target as HTMLSelectElement).value as ConstructionKind,
              })}
          >
            ${KIND_OPTIONS.map(
              (k) =>
                html`<option value=${k} ?selected=${k === c.kind}>
                  ${k}
                </option>`,
            )}
          </select></label
        >
        <label
          >Build-up
          <select
            .value=${c.buildUp}
            @change=${(e: Event) =>
              patch({
                buildUp: (e.target as HTMLSelectElement).value as BuildUpType,
              })}
          >
            <option value="solid" ?selected=${c.buildUp === 'solid'}>
              solid
            </option>
            <option value="built-up" ?selected=${c.buildUp === 'built-up'}>
              built-up
            </option>
          </select></label
        >
      </div>
      <div class="row">
        <label
          >Rsi (m²K/W)
          <input
            type="number"
            step="0.01"
            .value=${String(c.surface.insideM2KW)}
            @change=${(e: Event) =>
              patch({
                surface: {
                  ...c.surface,
                  insideM2KW: Number((e.target as HTMLInputElement).value),
                },
              })}
        /></label>
        <label
          >Rso (m²K/W)
          <input
            type="number"
            step="0.01"
            .value=${String(c.surface.outsideM2KW)}
            @change=${(e: Event) =>
              patch({
                surface: {
                  ...c.surface,
                  outsideM2KW: Number((e.target as HTMLInputElement).value),
                },
              })}
        /></label>
      </div>
      <label
        >Fixed U-value (optional, for rated windows/doors)
        <input
          type="number"
          step="0.1"
          .value=${c.fixedUValue !== undefined ? String(c.fixedUValue) : ''}
          @change=${(e: Event) => {
            const v = (e.target as HTMLInputElement).value;
            patch({ fixedUValue: v === '' ? undefined : Number(v) });
          }}
      /></label>

      ${c.fixedUValue === undefined ? this.renderLayers(c) : null}

      <p>
        Computed <span class="uvalue">U = ${uValue(c).toFixed(3)} W/m²K</span>
      </p>
      ${c.isStandard
        ? html`<p style="color: var(--color-muted); font-size: 0.75rem">
            Standard library entry — edits are saved with the project.
          </p>`
        : html`<button @click=${() => this.removeConstruction(c.id)}>
            Delete construction
          </button>`}
    `;
  }

  private renderLayers(c: Construction) {
    return html`
      <table>
        <thead>
          <tr>
            <th>Layer</th>
            <th>mm</th>
            <th>λ (W/mK)</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          ${c.layers.map(
            (layer, i) =>
              html`<tr>
                <td>
                  <input
                    .value=${layer.name}
                    @change=${(e: Event) =>
                      this.setLayer(c, i, {
                        name: (e.target as HTMLInputElement).value,
                      })}
                  />
                </td>
                <td>
                  <input
                    type="number"
                    step="1"
                    .value=${String(layer.thicknessMm)}
                    @change=${(e: Event) =>
                      this.setLayer(c, i, {
                        thicknessMm: Number(
                          (e.target as HTMLInputElement).value,
                        ),
                      })}
                  />
                </td>
                <td>
                  <input
                    type="number"
                    step="0.001"
                    .value=${String(layer.conductivityWmK)}
                    @change=${(e: Event) =>
                      this.setLayer(c, i, {
                        conductivityWmK: Number(
                          (e.target as HTMLInputElement).value,
                        ),
                      })}
                  />
                </td>
                <td>
                  <button @click=${() => this.removeLayer(c, i)}>✕</button>
                </td>
              </tr>`,
          )}
        </tbody>
      </table>
      <button @click=${() => this.addLayer(c)}>+ Add layer</button>
    `;
  }

  private setLayer(
    c: Construction,
    index: number,
    patch: Partial<Layer>,
  ): void {
    const layers = c.layers.map((l, i) =>
      i === index ? { ...l, ...patch } : l,
    );
    this.store.value?.updateConstruction(c.id, { layers });
  }

  private addLayer(c: Construction): void {
    const layers = [
      ...c.layers,
      { name: 'Layer', thicknessMm: 50, conductivityWmK: 0.04 },
    ];
    this.store.value?.updateConstruction(c.id, { layers });
  }

  private removeLayer(c: Construction, index: number): void {
    const layers = c.layers.filter((_, i) => i !== index);
    this.store.value?.updateConstruction(c.id, { layers });
  }

  private create(): void {
    const c: Construction = {
      id: newId(),
      name: 'New construction',
      kind: 'wall',
      buildUp: 'built-up',
      layers: [{ name: 'Layer', thicknessMm: 100, conductivityWmK: 0.04 }],
      surface: { insideM2KW: 0.13, outsideM2KW: 0.04 },
      isStandard: false,
    };
    this.store.value?.addConstruction(c);
    this.selectedId = c.id;
  }

  private removeConstruction(id: string): void {
    this.store.value?.removeConstruction(id);
    if (this.selectedId === id) this.selectedId = undefined;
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
    'heat-construction-editor': HeatConstructionEditor;
  }
}
