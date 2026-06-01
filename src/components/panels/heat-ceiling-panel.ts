import { LitElement, html, css } from 'lit';
import { customElement } from 'lit/decorators.js';
import {
  StoreController,
  EditorController,
} from '../../state/store-controller.ts';
import type {
  CeilingShape,
  InsulationLocation,
  Room,
} from '../../types/rooms.ts';
import '../common/heat-select.ts';
import './heat-construction-picker.ts';

const SHAPE_OPTIONS: { value: CeilingShape; label: string }[] = [
  { value: 'flat', label: 'Flat' },
  { value: 'fully-sloped', label: 'Fully sloped' },
  { value: 'sloped-with-knee-walls', label: 'Sloped + knee walls' },
];

const INSULATION_OPTIONS: { value: InsulationLocation; label: string }[] = [
  { value: 'at-ceiling', label: 'At ceiling' },
  { value: 'between-rafters', label: 'Between rafters' },
  { value: 'between-joists', label: 'Between joists' },
  { value: 'both', label: 'Both' },
];

/** Ceiling / external-roof editor for the selected room. */
@customElement('heat-ceiling-panel')
export class HeatCeilingPanel extends LitElement {
  static override styles = css`
    :host {
      display: flex;
      flex-direction: column;
      gap: var(--space-sm);
    }
    h4 {
      margin: var(--space-sm) 0 0;
      font-size: 0.9rem;
    }
    label.check {
      display: flex;
      align-items: center;
      gap: var(--space-sm);
      font-size: 0.85rem;
      color: var(--color-muted);
    }
    .exposure {
      font-size: 0.75rem;
      color: var(--color-muted);
    }
  `;

  private readonly store = new StoreController(this);
  private readonly editor = new EditorController(this);

  private get room(): Room | undefined {
    const sel = this.editor.value?.selection;
    if (sel?.kind !== 'room') return undefined;
    for (const f of this.store.value?.project.floors ?? []) {
      const r = f.rooms.find((x) => x.id === sel.id);
      if (r) return r;
    }
    return undefined;
  }

  override render() {
    const room = this.room;
    const store = this.store.value;
    if (!room || !store) return null;
    const c = room.ceiling;
    const set = (patch: Parameters<typeof store.setCeiling>[1]) =>
      store.setCeiling(room.id, patch);

    return html`
      <h4>Ceiling / roof</h4>
      <label class="check">
        <input
          type="checkbox"
          .checked=${c.isExternalRoof}
          @change=${(e: Event) =>
            set({ isExternalRoof: (e.target as HTMLInputElement).checked })}
        />
        External roof
      </label>
      <heat-construction-picker
        label=${c.isExternalRoof ? 'Roof construction' : 'Ceiling construction'}
        .value=${c.constructionId}
        .kinds=${c.isExternalRoof ? ['roof'] : ['ceiling']}
        @value-change=${(e: CustomEvent<string>) =>
          set({ constructionId: e.detail })}
      ></heat-construction-picker>
      ${c.isExternalRoof
        ? html`
            <heat-select
              label="Roof shape"
              .value=${c.shape}
              .options=${SHAPE_OPTIONS}
              @value-change=${(e: CustomEvent<string>) =>
                set({ shape: e.detail as CeilingShape })}
            ></heat-select>
            <heat-select
              label="Insulation location"
              .value=${c.insulationLocation ?? 'at-ceiling'}
              .options=${INSULATION_OPTIONS}
              @value-change=${(e: CustomEvent<string>) =>
                set({ insulationLocation: e.detail as InsulationLocation })}
            ></heat-select>
          `
        : null}
      <span class="exposure">Auto-detected exposure: ${c.exposure}</span>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'heat-ceiling-panel': HeatCeilingPanel;
  }
}
