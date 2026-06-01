import { LitElement, html, css } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { provide } from '@lit/context';
import { baseStyles, tokens } from '../styles/tokens.ts';
import { HeatingStore, heatingStoreContext } from '../state/store.ts';
import { EditorState, editorStateContext } from '../state/selected.ts';
import './layout/heat-toolbar.ts';
import './layout/heat-sidebar.ts';
import './layout/heat-statusbar.ts';
import './dialogs/heat-project-dialog.ts';
import './dialogs/heat-import-export.ts';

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
        overflow: auto;
        padding: var(--space-xl);
      }
      .placeholder {
        max-width: 42rem;
        padding: var(--space-lg);
        background: var(--color-surface);
        border-radius: var(--radius);
        line-height: 1.6;
      }
      code {
        color: var(--color-accent);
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
    const project = this.store.project;
    const roomCount = project.floors.reduce((n, f) => n + f.rooms.length, 0);
    return html`
      <heat-toolbar
        @new-project=${() => void this.store.newProject('New project')}
        @open-projects=${() => (this.projectsOpen = true)}
        @import-project=${() => (this.ioOpen = true)}
        @export-project=${() => (this.ioOpen = true)}
      ></heat-toolbar>
      <div class="body">
        <heat-sidebar></heat-sidebar>
        <main>
          <section class="placeholder">
            <p>
              <strong>${project.meta.name}</strong> — ${project.floors.length}
              floor(s), ${roomCount} room(s).
            </p>
            <p>
              Edit the design conditions in the sidebar. The drag-and-drop
              floor-plan editor lands here in the next phase. Use
              <code>Projects…</code>, <code>Import</code>, and
              <code>Export</code> to manage and round-trip projects.
            </p>
          </section>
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
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'heat-app': HeatApp;
  }
}
