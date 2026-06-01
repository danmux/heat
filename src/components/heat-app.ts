import { LitElement, html, css } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { provide } from '@lit/context';
import { baseStyles, tokens } from '../styles/tokens.ts';
import { HeatingStore, heatingStoreContext } from '../state/store.ts';
import { EditorState, editorStateContext } from '../state/selected.ts';
import './layout/heat-toolbar.ts';
import './layout/heat-sidebar.ts';
import './layout/heat-statusbar.ts';
import './editor/heat-floor-tabs.ts';
import './editor/heat-floor-plan.ts';
import './tables/heat-room-table.ts';
import './tables/heat-system-table.ts';
import './charts/heat-loss-chart.ts';
import './dialogs/heat-project-dialog.ts';
import './dialogs/heat-import-export.ts';
import './library/heat-construction-editor.ts';
import './library/heat-emitter-library.ts';

/**
 * Root application shell. Owns the single {@link HeatingStore} and the
 * transient {@link EditorState}, provides both via context, lays out the
 * toolbar / sidebar / editor / statusbar, and hosts the project + import/export
 * dialogs. The floor-plan editor fills the centre from Phase 2 onward.
 */
@customElement('heat-app')
export class HeatApp extends LitElement {
  static override styles = [
    tokens,
    baseStyles,
    css`
      :host {
        display: flex;
        flex-direction: column;
        height: 100vh;
        background: var(--color-bg);
        color: var(--color-text);
        font-family: var(--font-sans);
      }
      .body {
        flex: 1;
        display: flex;
        min-height: 0;
      }
      main {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
        min-height: 0;
      }
      heat-floor-plan {
        flex: 1;
        min-height: 0;
      }
      .table-dock {
        flex: 0 0 auto;
        max-height: 15rem;
        display: flex;
        border-top: 1px solid var(--color-border);
        background: var(--color-surface);
      }
      .tables {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
        overflow: hidden;
      }
      .tables .tabs {
        display: flex;
        gap: var(--space-xs);
        padding: var(--space-xs) var(--space-sm);
        border-bottom: 1px solid var(--color-border);
      }
      .tables .tabs button {
        background: transparent;
        color: var(--color-muted);
        border: none;
        border-bottom: 2px solid transparent;
        padding: var(--space-xs) var(--space-sm);
        font: inherit;
        cursor: pointer;
      }
      .tables .tabs button.active {
        color: var(--color-accent);
        border-bottom-color: var(--color-accent);
      }
      .tables .pane {
        flex: 1;
        min-height: 0;
        overflow: auto;
      }
      .table-dock heat-loss-chart {
        flex: 0 0 22rem;
        border-left: 1px solid var(--color-border);
      }
    `,
  ];

  /** Single source of truth for the current project, shared via context. */
  @provide({ context: heatingStoreContext })
  @property({ attribute: false })
  store = new HeatingStore();

  /** Transient editor state (tool, active floor, selection), shared via context. */
  @provide({ context: editorStateContext })
  @property({ attribute: false })
  editor = new EditorState();

  @state() private projectsOpen = false;
  @state() private ioOpen = false;
  @state() private constructionsOpen = false;
  @state() private emittersOpen = false;
  @state() private dockTab: 'rooms' | 'system' = 'rooms';

  private readonly onStoreChange = (): void => this.requestUpdate();

  override connectedCallback(): void {
    super.connectedCallback();
    this.store.addEventListener('change', this.onStoreChange);
    void this.store.init();
  }

  override disconnectedCallback(): void {
    this.store.removeEventListener('change', this.onStoreChange);
    super.disconnectedCallback();
  }

  override render() {
    return html`
      <heat-toolbar
        @new-project=${() => void this.store.newProject('New project')}
        @open-projects=${() => (this.projectsOpen = true)}
        @open-constructions=${() => (this.constructionsOpen = true)}
        @open-emitters=${() => (this.emittersOpen = true)}
        @import-project=${() => (this.ioOpen = true)}
        @export-project=${() => (this.ioOpen = true)}
      ></heat-toolbar>
      <div class="body">
        <heat-sidebar></heat-sidebar>
        <main>
          <heat-floor-tabs></heat-floor-tabs>
          <heat-floor-plan></heat-floor-plan>
          <div class="table-dock">
            <div class="tables">
              <div class="tabs">
                <button
                  class=${this.dockTab === 'rooms' ? 'active' : ''}
                  @click=${() => (this.dockTab = 'rooms')}
                >
                  Rooms
                </button>
                <button
                  class=${this.dockTab === 'system' ? 'active' : ''}
                  @click=${() => (this.dockTab = 'system')}
                >
                  System
                </button>
              </div>
              <div class="pane">
                ${this.dockTab === 'rooms'
                  ? html`<heat-room-table></heat-room-table>`
                  : html`<heat-system-table></heat-system-table>`}
              </div>
            </div>
            <heat-loss-chart></heat-loss-chart>
          </div>
        </main>
      </div>
      <heat-statusbar></heat-statusbar>
      <heat-project-dialog
        .open=${this.projectsOpen}
        @close=${() => (this.projectsOpen = false)}
      ></heat-project-dialog>
      <heat-import-export
        .open=${this.ioOpen}
        @close=${() => (this.ioOpen = false)}
      ></heat-import-export>
      <heat-construction-editor
        .open=${this.constructionsOpen}
        @close=${() => (this.constructionsOpen = false)}
      ></heat-construction-editor>
      <heat-emitter-library
        .open=${this.emittersOpen}
        @close=${() => (this.emittersOpen = false)}
      ></heat-emitter-library>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'heat-app': HeatApp;
  }
}
