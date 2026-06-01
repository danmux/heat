import { LitElement, html, css } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { StoreController } from '../../state/store-controller.ts';
import type { ProjectMeta } from '../../types/project.ts';
import {
  deleteProject,
  listProjects,
} from '../../persistence/project-repository.ts';
import { modalStyles } from './modal-styles.ts';

/** Multi-project manager: open, create, or delete stored projects. */
@customElement('heat-project-dialog')
export class HeatProjectDialog extends LitElement {
  static override styles = [
    modalStyles,
    css`
      ul {
        list-style: none;
        margin: 0;
        padding: 0;
        display: flex;
        flex-direction: column;
        gap: var(--space-xs);
        max-height: 50vh;
        overflow-y: auto;
      }
      li {
        display: flex;
        align-items: center;
        gap: var(--space-sm);
        padding: var(--space-sm);
        border: 1px solid var(--color-border);
        border-radius: var(--radius);
      }
      li.current {
        border-color: var(--color-accent);
      }
      .name {
        flex: 1;
        font-weight: 600;
      }
      .when {
        color: var(--color-muted);
        font-size: 0.8rem;
      }
      .new-row {
        display: flex;
        gap: var(--space-sm);
        margin-top: var(--space-md);
      }
      input {
        flex: 1;
        background: var(--color-bg);
        color: var(--color-text);
        border: 1px solid var(--color-border);
        border-radius: var(--radius);
        padding: var(--space-xs) var(--space-sm);
        font: inherit;
      }
    `,
  ];

  private readonly store = new StoreController(this);
  @property({ type: Boolean }) open = false;
  @state() private projects: ProjectMeta[] = [];
  @state() private newName = '';

  override updated(changed: Map<string, unknown>): void {
    if (changed.has('open') && this.open) void this.refresh();
  }

  private async refresh(): Promise<void> {
    try {
      this.projects = await listProjects();
    } catch {
      this.projects = [];
    }
  }

  override render() {
    if (!this.open) return null;
    const currentId = this.store.value?.project.meta.id;
    return html`
      <div class="backdrop" @click=${this.close}></div>
      <div class="dialog" role="dialog" aria-label="Projects">
        <h2>Projects</h2>
        <ul>
          ${this.projects.map(
            (p) => html`
              <li class=${p.id === currentId ? 'current' : ''}>
                <span class="name">${p.name}</span>
                <span class="when"
                  >${new Date(p.modified).toLocaleString()}</span
                >
                <button @click=${() => this.openProject(p.id)}>Open</button>
                <button @click=${() => this.removeProject(p.id)}>Delete</button>
              </li>
            `,
          )}
          ${this.projects.length === 0
            ? html`<li><span class="when">No saved projects yet.</span></li>`
            : null}
        </ul>
        <div class="new-row">
          <input
            placeholder="New project name"
            .value=${this.newName}
            @input=${(e: Event) =>
              (this.newName = (e.target as HTMLInputElement).value)}
          />
          <button @click=${this.create}>Create</button>
        </div>
        <div class="actions">
          <button @click=${this.close}>Close</button>
        </div>
      </div>
    `;
  }

  private async openProject(id: string): Promise<void> {
    await this.store.value?.openProject(id);
    this.close();
  }

  private async create(): Promise<void> {
    const name = this.newName.trim() || 'New project';
    await this.store.value?.newProject(name);
    this.newName = '';
    this.close();
  }

  private async removeProject(id: string): Promise<void> {
    await deleteProject(id);
    await this.refresh();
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
    'heat-project-dialog': HeatProjectDialog;
  }
}
