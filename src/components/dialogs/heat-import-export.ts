import { LitElement, html, css } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { StoreController } from '../../state/store-controller.ts';
import { downloadYaml, readYamlFile } from '../../io/yaml.ts';
import { modalStyles } from './modal-styles.ts';

/** YAML import/export dialog. Export downloads the current project; import
 * reads a `.yaml` file, validates it, and adopts it as the current project. */
@customElement('heat-import-export')
export class HeatImportExport extends LitElement {
  static override styles = [
    modalStyles,
    css`
      p {
        margin: 0;
        color: var(--color-muted);
        font-size: 0.9rem;
      }
      .row {
        display: flex;
        gap: var(--space-sm);
        align-items: center;
      }
      input[type='file'] {
        color: var(--color-muted);
        font: inherit;
      }
      .error {
        color: var(--color-undersized);
        font-size: 0.85rem;
      }
    `,
  ];

  private readonly store = new StoreController(this);
  @property({ type: Boolean }) open = false;
  @state() private error = '';

  override render() {
    if (!this.open) return null;
    return html`
      <div class="backdrop" @click=${this.close}></div>
      <div class="dialog" role="dialog" aria-label="Import / export">
        <h2>Import / export YAML</h2>
        <p>Export the current project, or import one from a YAML file.</p>
        <div class="row">
          <button @click=${this.export}>Export current project</button>
        </div>
        <div class="row">
          <label for="yaml-file">Import:</label>
          <input
            id="yaml-file"
            type="file"
            accept=".yaml,.yml,text/yaml"
            @change=${this.import}
          />
        </div>
        ${this.error ? html`<p class="error">${this.error}</p>` : null}
        <div class="actions">
          <button @click=${this.close}>Close</button>
        </div>
      </div>
    `;
  }

  private export(): void {
    const store = this.store.value;
    if (store) downloadYaml(store.project);
  }

  private async import(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.error = '';
    try {
      const project = await readYamlFile(file);
      await this.store.value?.importProject(project);
      this.close();
    } catch (err) {
      this.error =
        err instanceof Error ? err.message : 'Failed to import file.';
    } finally {
      input.value = '';
    }
  }

  private close(): void {
    this.open = false;
    this.error = '';
    this.dispatchEvent(
      new CustomEvent('close', { bubbles: true, composed: true }),
    );
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'heat-import-export': HeatImportExport;
  }
}
