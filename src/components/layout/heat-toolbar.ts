import { LitElement, html, css } from 'lit';
import { customElement } from 'lit/decorators.js';
import {
  StoreController,
  EditorController,
} from '../../state/store-controller.ts';
import type { ToolId } from '../../state/selected.ts';

/** Tools available in the editor toolbar (extended in later phases). */
const TOOLS: { id: ToolId; label: string }[] = [
  { id: 'select', label: 'Select' },
  { id: 'draw-room', label: 'Draw room' },
  { id: 'add-window', label: 'Window' },
  { id: 'add-door', label: 'Door' },
  { id: 'place-emitter', label: 'Emitter' },
  { id: 'place-zone', label: 'Zone' },
  { id: 'draw-pipe', label: 'Pipe' },
  { id: 'place-source', label: 'Heat source' },
];

/**
 * Top toolbar: tool selection, project name, and project actions. Tools write
 * to the transient editor state; project actions are dispatched as bubbling
 * events the shell (`heat-app`) handles by opening the relevant dialog.
 */
@customElement('heat-toolbar')
export class HeatToolbar extends LitElement {
  static override styles = css`
    :host {
      display: flex;
      align-items: center;
      gap: var(--space-md);
      padding: var(--space-sm) var(--space-lg);
      border-bottom: 1px solid var(--color-border);
      background: var(--color-surface);
    }
    .brand {
      font-weight: 600;
    }
    .brand .accent {
      color: var(--color-accent);
    }
    input.name {
      background: var(--color-bg);
      color: var(--color-text);
      border: 1px solid var(--color-border);
      border-radius: var(--radius);
      padding: var(--space-xs) var(--space-sm);
      font: inherit;
      min-width: 14rem;
    }
    .spacer {
      flex: 1;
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
    button:hover {
      border-color: var(--color-accent);
    }
    button.tool.active {
      border-color: var(--color-accent);
      color: var(--color-accent);
    }
    .divider {
      width: 1px;
      align-self: stretch;
      background: var(--color-border);
      margin: 0 var(--space-xs);
    }
  `;

  private readonly store = new StoreController(this);
  private readonly editor = new EditorController(this);

  override render() {
    const store = this.store.value;
    const editor = this.editor.value;
    const name = store?.project.meta.name ?? '';
    return html`
      <span class="brand">Heat <span class="accent">·</span></span>
      ${TOOLS.map(
        (t) =>
          html`<button
            class="tool ${editor?.activeTool === t.id ? 'active' : ''}"
            @click=${() => editor?.setTool(t.id)}
          >
            ${t.label}
          </button>`,
      )}
      <span class="divider"></span>
      <input
        class="name"
        .value=${name}
        aria-label="Project name"
        @change=${(e: Event) =>
          store?.renameProject((e.target as HTMLInputElement).value)}
      />
      <span class="spacer"></span>
      <button @click=${() => this.emit('open-constructions')}>
        Constructions…
      </button>
      <button @click=${() => this.emit('open-emitters')}>Emitters…</button>
      <button @click=${() => this.emit('new-project')}>New</button>
      <button @click=${() => this.emit('open-projects')}>Projects…</button>
      <button @click=${() => this.emit('import-project')}>Import</button>
      <button @click=${() => this.emit('export-project')}>Export</button>
    `;
  }

  private emit(type: string): void {
    this.dispatchEvent(
      new CustomEvent(type, { bubbles: true, composed: true }),
    );
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'heat-toolbar': HeatToolbar;
  }
}
