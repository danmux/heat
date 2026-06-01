import { LitElement, html, css } from 'lit';
import { customElement } from 'lit/decorators.js';
import {
  StoreController,
  EditorController,
} from '../../state/store-controller.ts';
import type { Opening, Room } from '../../types/rooms.ts';
import { WALL_SIDES } from '../../types/geometry.ts';
import '../common/heat-number-field.ts';
import './heat-construction-picker.ts';

/** Contextual panel for the selected window/door. */
@customElement('heat-opening-panel')
export class HeatOpeningPanel extends LitElement {
  static override styles = css`
    :host {
      display: flex;
      flex-direction: column;
      gap: var(--space-md);
    }
    h3 {
      margin: 0;
      font-size: 0.95rem;
      text-transform: capitalize;
    }
    .grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: var(--space-sm) var(--space-md);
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

  private get found(): { room: Room; opening: Opening } | undefined {
    const sel = this.editor.value?.selection;
    if (sel?.kind !== 'opening') return undefined;
    for (const f of this.store.value?.project.floors ?? []) {
      for (const room of f.rooms) {
        for (const side of WALL_SIDES) {
          const opening = room.walls[side].openings.find(
            (o) => o.id === sel.id,
          );
          if (opening) return { room, opening };
        }
      }
    }
    return undefined;
  }

  override render() {
    const found = this.found;
    const store = this.store.value;
    if (!found || !store) return null;
    const { room, opening } = found;
    const set = (patch: Partial<Opening>) =>
      store.updateOpening(room.id, opening.id, patch);

    return html`
      <h3>${opening.kind}</h3>
      <div class="grid">
        <heat-number-field
          label="Width"
          unit="mm"
          step="50"
          .value=${opening.widthMm}
          @value-change=${(e: CustomEvent<number>) =>
            set({ widthMm: e.detail })}
        ></heat-number-field>
        <heat-number-field
          label="Height"
          unit="mm"
          step="50"
          .value=${opening.heightMm}
          @value-change=${(e: CustomEvent<number>) =>
            set({ heightMm: e.detail })}
        ></heat-number-field>
        <heat-number-field
          label="Offset along wall"
          unit="mm"
          step="50"
          .value=${opening.offsetMm}
          @value-change=${(e: CustomEvent<number>) =>
            set({ offsetMm: e.detail })}
        ></heat-number-field>
      </div>
      <heat-construction-picker
        label="Glazing / door"
        .value=${opening.constructionId}
        .kinds=${[opening.kind]}
        @value-change=${(e: CustomEvent<string>) =>
          set({ constructionId: e.detail })}
      ></heat-construction-picker>
      <button
        class="delete"
        @click=${() => store.removeOpening(room.id, opening.id)}
      >
        Delete ${opening.kind}
      </button>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'heat-opening-panel': HeatOpeningPanel;
  }
}
