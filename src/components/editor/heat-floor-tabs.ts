import { LitElement, html, css } from 'lit';
import { customElement } from 'lit/decorators.js';
import {
  StoreController,
  EditorController,
} from '../../state/store-controller.ts';

/** Multi-floor switcher with an "add floor" action. */
@customElement('heat-floor-tabs')
export class HeatFloorTabs extends LitElement {
  static override styles = css`
    :host {
      display: flex;
      align-items: center;
      gap: var(--space-xs);
      padding: var(--space-xs) var(--space-md);
      border-bottom: 1px solid var(--color-border);
      background: var(--color-surface);
    }
    button {
      background: var(--color-surface-2);
      color: var(--color-text);
      border: 1px solid var(--color-border);
      border-radius: var(--radius);
      padding: var(--space-xs) var(--space-md);
      font: inherit;
      cursor: pointer;
    }
    button.active {
      border-color: var(--color-accent);
      color: var(--color-accent);
    }
    .add {
      margin-left: var(--space-sm);
    }
  `;

  private readonly store = new StoreController(this);
  private readonly editor = new EditorController(this);

  override render() {
    const store = this.store.value;
    const editor = this.editor.value;
    if (!store || !editor) return null;
    const floors = [...store.project.floors].sort((a, b) => a.level - b.level);
    return html`
      ${floors.map(
        (f) =>
          html`<button
            class=${f.level === editor.activeFloorLevel ? 'active' : ''}
            @click=${() => editor.setFloor(f.level)}
          >
            ${f.name}
          </button>`,
      )}
      <button class="add" @click=${this.addFloor}>+ Floor</button>
    `;
  }

  private addFloor(): void {
    const store = this.store.value;
    if (!store) return;
    const id = store.addFloor();
    const floor = store.project.floors.find((f) => f.id === id);
    if (floor) this.editor.value?.setFloor(floor.level);
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'heat-floor-tabs': HeatFloorTabs;
  }
}
